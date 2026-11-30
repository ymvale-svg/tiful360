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
      activity_log: {
        Row: {
          action: string
          company_id: string | null
          created_at: string
          details: string | null
          employee_id: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          performed_by: string | null
          performed_by_name: string | null
        }
        Insert: {
          action: string
          company_id?: string | null
          created_at?: string
          details?: string | null
          employee_id?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          performed_by?: string | null
          performed_by_name?: string | null
        }
        Update: {
          action?: string
          company_id?: string | null
          created_at?: string
          details?: string | null
          employee_id?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          performed_by?: string | null
          performed_by_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_log_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_log_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
        ]
      }
      alerts: {
        Row: {
          category: string
          company_id: string | null
          created_at: string
          id: string
          is_resolved: boolean
          related_asset_id: string | null
          related_employee_id: string | null
          resolved_at: string | null
          severity: Database["public"]["Enums"]["alert_severity"]
          target_date: string | null
          title: string
        }
        Insert: {
          category: string
          company_id?: string | null
          created_at?: string
          id?: string
          is_resolved?: boolean
          related_asset_id?: string | null
          related_employee_id?: string | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["alert_severity"]
          target_date?: string | null
          title: string
        }
        Update: {
          category?: string
          company_id?: string | null
          created_at?: string
          id?: string
          is_resolved?: boolean
          related_asset_id?: string | null
          related_employee_id?: string | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["alert_severity"]
          target_date?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_related_asset_id_fkey"
            columns: ["related_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_related_employee_id_fkey"
            columns: ["related_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_related_employee_id_fkey"
            columns: ["related_employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
        ]
      }
      allowed_ips: {
        Row: {
          created_at: string
          id: string
          ip: string
          label: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          ip: string
          label?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          ip?: string
          label?: string | null
        }
        Relationships: []
      }
      announcements: {
        Row: {
          company_id: string | null
          content: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          published_at: string
          sender_name: string | null
          sender_role: string | null
          title: string
        }
        Insert: {
          company_id?: string | null
          content: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          published_at?: string
          sender_name?: string | null
          sender_role?: string | null
          title: string
        }
        Update: {
          company_id?: string | null
          content?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          published_at?: string
          sender_name?: string | null
          sender_role?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      api_key_companies: {
        Row: {
          api_key_id: string
          company_id: string
          created_at: string
        }
        Insert: {
          api_key_id: string
          company_id: string
          created_at?: string
        }
        Update: {
          api_key_id?: string
          company_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_key_companies_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_key_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          company_id: string
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          owner_user_id: string | null
          scopes: string[]
        }
        Insert: {
          company_id: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          owner_user_id?: string | null
          scopes?: string[]
        }
        Update: {
          company_id?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          owner_user_id?: string | null
          scopes?: string[]
        }
        Relationships: []
      }
      api_request_log: {
        Row: {
          action: string
          api_key_id: string | null
          company_id: string | null
          created_at: string
          error: string | null
          id: string
          ip: string | null
          key_prefix: string | null
          owner_user_id: string | null
          record_id: string | null
          requested_ids: Json | null
          resource: string
          status: string
        }
        Insert: {
          action: string
          api_key_id?: string | null
          company_id?: string | null
          created_at?: string
          error?: string | null
          id?: string
          ip?: string | null
          key_prefix?: string | null
          owner_user_id?: string | null
          record_id?: string | null
          requested_ids?: Json | null
          resource: string
          status: string
        }
        Update: {
          action?: string
          api_key_id?: string | null
          company_id?: string | null
          created_at?: string
          error?: string | null
          id?: string
          ip?: string | null
          key_prefix?: string | null
          owner_user_id?: string | null
          record_id?: string | null
          requested_ids?: Json | null
          resource?: string
          status?: string
        }
        Relationships: []
      }
      asset_categories: {
        Row: {
          category_name: string
          company_id: string | null
          created_at: string
          default_notification_days_before: number | null
          default_owner_role: string | null
          description: string | null
          domain: string
          fulfillment_track: string | null
          icon: string | null
          id: string
          is_assignable: boolean
          onboarding_form_group: string | null
          prefix: string
          protocol_field_defaults: Json
          protocol_type: Database["public"]["Enums"]["protocol_domain"]
          show_in_onboarding: boolean | null
          signing_protocol: string | null
          skip_handover_form: boolean
          skip_return_form: boolean
          sort_order: number
        }
        Insert: {
          category_name: string
          company_id?: string | null
          created_at?: string
          default_notification_days_before?: number | null
          default_owner_role?: string | null
          description?: string | null
          domain?: string
          fulfillment_track?: string | null
          icon?: string | null
          id?: string
          is_assignable?: boolean
          onboarding_form_group?: string | null
          prefix: string
          protocol_field_defaults?: Json
          protocol_type?: Database["public"]["Enums"]["protocol_domain"]
          show_in_onboarding?: boolean | null
          signing_protocol?: string | null
          skip_handover_form?: boolean
          skip_return_form?: boolean
          sort_order?: number
        }
        Update: {
          category_name?: string
          company_id?: string | null
          created_at?: string
          default_notification_days_before?: number | null
          default_owner_role?: string | null
          description?: string | null
          domain?: string
          fulfillment_track?: string | null
          icon?: string | null
          id?: string
          is_assignable?: boolean
          onboarding_form_group?: string | null
          prefix?: string
          protocol_field_defaults?: Json
          protocol_type?: Database["public"]["Enums"]["protocol_domain"]
          show_in_onboarding?: boolean | null
          signing_protocol?: string | null
          skip_handover_form?: boolean
          skip_return_form?: boolean
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "asset_categories_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_documents: {
        Row: {
          asset_id: string
          company_id: string
          document_label: string | null
          document_type: string
          expiry_date: string | null
          file_name: string
          file_size_bytes: number | null
          file_url: string
          id: string
          is_archived: boolean
          notes: string | null
          period: string | null
          uploaded_at: string
          uploaded_by: string | null
        }
        Insert: {
          asset_id: string
          company_id: string
          document_label?: string | null
          document_type?: string
          expiry_date?: string | null
          file_name: string
          file_size_bytes?: number | null
          file_url: string
          id?: string
          is_archived?: boolean
          notes?: string | null
          period?: string | null
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          asset_id?: string
          company_id?: string
          document_label?: string | null
          document_type?: string
          expiry_date?: string | null
          file_name?: string
          file_size_bytes?: number | null
          file_url?: string
          id?: string
          is_archived?: boolean
          notes?: string | null
          period?: string | null
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      asset_group_models: {
        Row: {
          company_id: string
          created_at: string
          group_id: string
          id: string
          is_active: boolean
          manufacturer: string | null
          name: string
          notes: string | null
          sort_order: number
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          group_id: string
          id?: string
          is_active?: boolean
          manufacturer?: string | null
          name: string
          notes?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          group_id?: string
          id?: string
          is_active?: boolean
          manufacturer?: string | null
          name?: string
          notes?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_group_models_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_group_models_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "asset_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_groups: {
        Row: {
          category_id: string
          company_id: string
          created_at: string
          default_owner_role: string | null
          description: string | null
          hidden_category_fields: string[]
          id: string
          is_vehicle_related: boolean
          name: string
          sort_order: number
          updated_at: string
          visible_builtin_fields: Json | null
        }
        Insert: {
          category_id: string
          company_id: string
          created_at?: string
          default_owner_role?: string | null
          description?: string | null
          hidden_category_fields?: string[]
          id?: string
          is_vehicle_related?: boolean
          name: string
          sort_order?: number
          updated_at?: string
          visible_builtin_fields?: Json | null
        }
        Update: {
          category_id?: string
          company_id?: string
          created_at?: string
          default_owner_role?: string | null
          description?: string | null
          hidden_category_fields?: string[]
          id?: string
          is_vehicle_related?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
          visible_builtin_fields?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_groups_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "asset_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_handover_forms: {
        Row: {
          asset_id: string
          attached_document_url: string | null
          company_id: string
          created_at: string
          created_by: string | null
          delivery_method: string
          direction: string
          employee_id: string
          form_snapshot: Json
          free_text: string | null
          group_id: string | null
          id: string
          issuer_signature: string | null
          media: Json
          odometer_km: number | null
          pdf_url: string | null
          protocol_subtype: string | null
          protocol_type: string
          selected_fields: Json
          short_code: string | null
          sign_token: string
          signature_data: string | null
          signed_at: string | null
          status: string
        }
        Insert: {
          asset_id: string
          attached_document_url?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          delivery_method?: string
          direction?: string
          employee_id: string
          form_snapshot?: Json
          free_text?: string | null
          group_id?: string | null
          id?: string
          issuer_signature?: string | null
          media?: Json
          odometer_km?: number | null
          pdf_url?: string | null
          protocol_subtype?: string | null
          protocol_type?: string
          selected_fields?: Json
          short_code?: string | null
          sign_token?: string
          signature_data?: string | null
          signed_at?: string | null
          status?: string
        }
        Update: {
          asset_id?: string
          attached_document_url?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          delivery_method?: string
          direction?: string
          employee_id?: string
          form_snapshot?: Json
          free_text?: string | null
          group_id?: string | null
          id?: string
          issuer_signature?: string | null
          media?: Json
          odometer_km?: number | null
          pdf_url?: string | null
          protocol_subtype?: string | null
          protocol_type?: string
          selected_fields?: Json
          short_code?: string | null
          sign_token?: string
          signature_data?: string | null
          signed_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_handover_forms_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_handover_forms_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_handover_forms_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_handover_forms_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "asset_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          account_url: string | null
          account_username: string | null
          asset_code: string
          asset_name: string
          assigned_site_id: string | null
          category_id: string
          company_id: string | null
          condition: string
          container_id: string | null
          created_at: string
          current_km: number | null
          current_owner_id: string | null
          custom_fields: Json | null
          expiry_date: string | null
          fuel_type: string | null
          group_id: string | null
          id: string
          insurance_company: string | null
          insurance_expiry: string | null
          insurance_policy_number: string | null
          license_expires_at: string | null
          license_expiry: string | null
          license_plate: string | null
          manufacturer_model: string | null
          mfa_enabled: boolean | null
          notes: string | null
          notification_days_before: number | null
          password_expires_at: string | null
          serial_number: string | null
          site_location: string | null
          status: Database["public"]["Enums"]["asset_status"]
          test_expiry: string | null
          updated_at: string
          vehicle_type: string | null
          year_of_manufacture: number | null
        }
        Insert: {
          account_url?: string | null
          account_username?: string | null
          asset_code: string
          asset_name: string
          assigned_site_id?: string | null
          category_id: string
          company_id?: string | null
          condition?: string
          container_id?: string | null
          created_at?: string
          current_km?: number | null
          current_owner_id?: string | null
          custom_fields?: Json | null
          expiry_date?: string | null
          fuel_type?: string | null
          group_id?: string | null
          id?: string
          insurance_company?: string | null
          insurance_expiry?: string | null
          insurance_policy_number?: string | null
          license_expires_at?: string | null
          license_expiry?: string | null
          license_plate?: string | null
          manufacturer_model?: string | null
          mfa_enabled?: boolean | null
          notes?: string | null
          notification_days_before?: number | null
          password_expires_at?: string | null
          serial_number?: string | null
          site_location?: string | null
          status?: Database["public"]["Enums"]["asset_status"]
          test_expiry?: string | null
          updated_at?: string
          vehicle_type?: string | null
          year_of_manufacture?: number | null
        }
        Update: {
          account_url?: string | null
          account_username?: string | null
          asset_code?: string
          asset_name?: string
          assigned_site_id?: string | null
          category_id?: string
          company_id?: string | null
          condition?: string
          container_id?: string | null
          created_at?: string
          current_km?: number | null
          current_owner_id?: string | null
          custom_fields?: Json | null
          expiry_date?: string | null
          fuel_type?: string | null
          group_id?: string | null
          id?: string
          insurance_company?: string | null
          insurance_expiry?: string | null
          insurance_policy_number?: string | null
          license_expires_at?: string | null
          license_expiry?: string | null
          license_plate?: string | null
          manufacturer_model?: string | null
          mfa_enabled?: boolean | null
          notes?: string | null
          notification_days_before?: number | null
          password_expires_at?: string | null
          serial_number?: string | null
          site_location?: string | null
          status?: Database["public"]["Enums"]["asset_status"]
          test_expiry?: string | null
          updated_at?: string
          vehicle_type?: string | null
          year_of_manufacture?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_assigned_site_id_fkey"
            columns: ["assigned_site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "asset_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_container_id_fkey"
            columns: ["container_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_current_owner_id_fkey"
            columns: ["current_owner_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_current_owner_id_fkey"
            columns: ["current_owner_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "asset_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_agent_heartbeats: {
        Row: {
          agent_version: string | null
          clock_ip: string | null
          clock_reachable: boolean | null
          company_id: string
          created_at: string
          device_key: string
          id: string
          last_error: string | null
          last_seen_at: string
          last_success_at: string | null
          updated_at: string
        }
        Insert: {
          agent_version?: string | null
          clock_ip?: string | null
          clock_reachable?: boolean | null
          company_id: string
          created_at?: string
          device_key?: string
          id?: string
          last_error?: string | null
          last_seen_at?: string
          last_success_at?: string | null
          updated_at?: string
        }
        Update: {
          agent_version?: string | null
          clock_ip?: string | null
          clock_reachable?: boolean | null
          company_id?: string
          created_at?: string
          device_key?: string
          id?: string
          last_error?: string | null
          last_seen_at?: string
          last_success_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_agent_heartbeats_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_corrections: {
        Row: {
          absence_type: Database["public"]["Enums"]["leave_request_type"] | null
          applied_at: string | null
          attachment_url: string | null
          attendance_record_id: string | null
          company_id: string
          correction_date: string
          created_at: string
          employee_id: string
          id: string
          initiated_by: string
          manager_id: string | null
          manager_note: string | null
          original_check_in: string | null
          original_check_out: string | null
          payroll_notified_at: string | null
          reason: string | null
          requested_check_in: string | null
          requested_check_out: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          absence_type?: Database["public"]["Enums"]["leave_request_type"] | null
          applied_at?: string | null
          attachment_url?: string | null
          attendance_record_id?: string | null
          company_id: string
          correction_date: string
          created_at?: string
          employee_id: string
          id?: string
          initiated_by?: string
          manager_id?: string | null
          manager_note?: string | null
          original_check_in?: string | null
          original_check_out?: string | null
          payroll_notified_at?: string | null
          reason?: string | null
          requested_check_in?: string | null
          requested_check_out?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          absence_type?: Database["public"]["Enums"]["leave_request_type"] | null
          applied_at?: string | null
          attachment_url?: string | null
          attendance_record_id?: string | null
          company_id?: string
          correction_date?: string
          created_at?: string
          employee_id?: string
          id?: string
          initiated_by?: string
          manager_id?: string | null
          manager_note?: string | null
          original_check_in?: string | null
          original_check_out?: string | null
          payroll_notified_at?: string | null
          reason?: string | null
          requested_check_in?: string | null
          requested_check_out?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      attendance_month_reports: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          company_id: string
          created_at: string
          employee_confirmed_at: string | null
          employee_id: string
          id: string
          month: string
          sent_at: string | null
          sent_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          company_id: string
          created_at?: string
          employee_confirmed_at?: string | null
          employee_id: string
          id?: string
          month: string
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          company_id?: string
          created_at?: string
          employee_confirmed_at?: string | null
          employee_id?: string
          id?: string
          month?: string
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_month_reports_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_month_reports_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_month_reports_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_punches: {
        Row: {
          company_id: string
          created_at: string
          direction: string
          edited_at: string | null
          edited_by: string | null
          employee_code_raw: string
          employee_id: string | null
          geo_address: string | null
          id: string
          processed_at: string | null
          processed_by: string | null
          punch_at: string
          raw_payload: Json | null
          source: string
          status: string
        }
        Insert: {
          company_id: string
          created_at?: string
          direction?: string
          edited_at?: string | null
          edited_by?: string | null
          employee_code_raw: string
          employee_id?: string | null
          geo_address?: string | null
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          punch_at: string
          raw_payload?: Json | null
          source?: string
          status?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          direction?: string
          edited_at?: string | null
          edited_by?: string | null
          employee_code_raw?: string
          employee_id?: string | null
          geo_address?: string | null
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          punch_at?: string
          raw_payload?: Json | null
          source?: string
          status?: string
        }
        Relationships: []
      }
      attendance_records: {
        Row: {
          check_in: string | null
          check_out: string | null
          company_id: string | null
          created_at: string
          date: string
          employee_id: string
          id: string
          notes: string | null
          source: string
        }
        Insert: {
          check_in?: string | null
          check_out?: string | null
          company_id?: string | null
          created_at?: string
          date: string
          employee_id: string
          id?: string
          notes?: string | null
          source?: string
        }
        Update: {
          check_in?: string | null
          check_out?: string | null
          company_id?: string | null
          created_at?: string
          date?: string
          employee_id?: string
          id?: string
          notes?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_unmatched_alerts: {
        Row: {
          alert_date: string
          company_id: string
          employee_code_raw: string
          sent_at: string
        }
        Insert: {
          alert_date: string
          company_id: string
          employee_code_raw: string
          sent_at?: string
        }
        Update: {
          alert_date?: string
          company_id?: string
          employee_code_raw?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_unmatched_alerts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      category_fields: {
        Row: {
          category_id: string
          company_id: string | null
          created_at: string
          field_name: string
          field_options: Json | null
          field_type: Database["public"]["Enums"]["field_type"]
          group_id: string | null
          id: string
          is_expiry_field: boolean
          is_required: boolean
          sort_order: number
        }
        Insert: {
          category_id: string
          company_id?: string | null
          created_at?: string
          field_name: string
          field_options?: Json | null
          field_type?: Database["public"]["Enums"]["field_type"]
          group_id?: string | null
          id?: string
          is_expiry_field?: boolean
          is_required?: boolean
          sort_order?: number
        }
        Update: {
          category_id?: string
          company_id?: string | null
          created_at?: string
          field_name?: string
          field_options?: Json | null
          field_type?: Database["public"]["Enums"]["field_type"]
          group_id?: string | null
          id?: string
          is_expiry_field?: boolean
          is_required?: boolean
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "category_fields_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "asset_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_fields_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_fields_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "asset_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          attendance_corrections_auto_approve: boolean
          created_at: string
          created_by: string | null
          domain_labels: Json | null
          expiry_notification_emails: string | null
          git_base_url: string | null
          git_custname: string | null
          git_default_site_code: string | null
          git_enabled: boolean
          git_password_encrypted: string | null
          git_username: string | null
          hr_emails: string | null
          id: string
          it_emails: string | null
          logo_url: string | null
          michpal_absence_codes: Json
          name: string
          operations_emails: string | null
          payroll_emails: string | null
          portal_logo_url: string | null
          portal_name: string | null
          portal_primary_color: string | null
          secretariat_emails: string | null
          updated_at: string
        }
        Insert: {
          attendance_corrections_auto_approve?: boolean
          created_at?: string
          created_by?: string | null
          domain_labels?: Json | null
          expiry_notification_emails?: string | null
          git_base_url?: string | null
          git_custname?: string | null
          git_default_site_code?: string | null
          git_enabled?: boolean
          git_password_encrypted?: string | null
          git_username?: string | null
          hr_emails?: string | null
          id?: string
          it_emails?: string | null
          logo_url?: string | null
          michpal_absence_codes?: Json
          name: string
          operations_emails?: string | null
          payroll_emails?: string | null
          portal_logo_url?: string | null
          portal_name?: string | null
          portal_primary_color?: string | null
          secretariat_emails?: string | null
          updated_at?: string
        }
        Update: {
          attendance_corrections_auto_approve?: boolean
          created_at?: string
          created_by?: string | null
          domain_labels?: Json | null
          expiry_notification_emails?: string | null
          git_base_url?: string | null
          git_custname?: string | null
          git_default_site_code?: string | null
          git_enabled?: boolean
          git_password_encrypted?: string | null
          git_username?: string | null
          hr_emails?: string | null
          id?: string
          it_emails?: string | null
          logo_url?: string | null
          michpal_absence_codes?: Json
          name?: string
          operations_emails?: string | null
          payroll_emails?: string | null
          portal_logo_url?: string | null
          portal_name?: string | null
          portal_primary_color?: string | null
          secretariat_emails?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      company_email_templates: {
        Row: {
          body_html: string
          company_id: string
          created_at: string
          id: string
          subject: string
          template_key: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          body_html: string
          company_id: string
          created_at?: string
          id?: string
          subject: string
          template_key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body_html?: string
          company_id?: string
          created_at?: string
          id?: string
          subject?: string
          template_key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      company_holidays: {
        Row: {
          company_id: string
          created_at: string
          holiday_date: string
          id: string
          name: string
        }
        Insert: {
          company_id: string
          created_at?: string
          holiday_date: string
          id?: string
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          holiday_date?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_holidays_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      digital_access: {
        Row: {
          access_type: string
          company_id: string | null
          created_at: string
          employee_id: string
          id: string
          license_expires_at: string | null
          notes: string | null
          password_expires_at: string | null
          permission_level: Database["public"]["Enums"]["permission_level"]
          resource_path: string
          status: Database["public"]["Enums"]["access_status"]
          updated_at: string
        }
        Insert: {
          access_type: string
          company_id?: string | null
          created_at?: string
          employee_id: string
          id?: string
          license_expires_at?: string | null
          notes?: string | null
          password_expires_at?: string | null
          permission_level?: Database["public"]["Enums"]["permission_level"]
          resource_path: string
          status?: Database["public"]["Enums"]["access_status"]
          updated_at?: string
        }
        Update: {
          access_type?: string
          company_id?: string | null
          created_at?: string
          employee_id?: string
          id?: string
          license_expires_at?: string | null
          notes?: string | null
          password_expires_at?: string | null
          permission_level?: Database["public"]["Enums"]["permission_level"]
          resource_path?: string
          status?: Database["public"]["Enums"]["access_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "digital_access_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_access_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_access_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
        ]
      }
      document_protocols: {
        Row: {
          body_template: string
          category_id: string | null
          company_id: string | null
          created_at: string
          display_name: string
          field_defaults: Json
          group_id: string | null
          id: string
          protocol_type: string
          requires_employee_sig: boolean
          requires_issuer_sig: boolean
          updated_at: string
          validity_days: number | null
        }
        Insert: {
          body_template: string
          category_id?: string | null
          company_id?: string | null
          created_at?: string
          display_name: string
          field_defaults?: Json
          group_id?: string | null
          id?: string
          protocol_type: string
          requires_employee_sig?: boolean
          requires_issuer_sig?: boolean
          updated_at?: string
          validity_days?: number | null
        }
        Update: {
          body_template?: string
          category_id?: string | null
          company_id?: string | null
          created_at?: string
          display_name?: string
          field_defaults?: Json
          group_id?: string | null
          id?: string
          protocol_type?: string
          requires_employee_sig?: boolean
          requires_issuer_sig?: boolean
          updated_at?: string
          validity_days?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "document_protocols_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "asset_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_protocols_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "asset_groups"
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
      employee_dependents: {
        Row: {
          birth_date: string | null
          company_id: string | null
          created_at: string
          employee_id: string
          full_name: string
          id: string
          id_number: string | null
          is_in_custody: boolean
          receives_allowance: boolean
          updated_at: string
        }
        Insert: {
          birth_date?: string | null
          company_id?: string | null
          created_at?: string
          employee_id: string
          full_name: string
          id?: string
          id_number?: string | null
          is_in_custody?: boolean
          receives_allowance?: boolean
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          company_id?: string | null
          created_at?: string
          employee_id?: string
          full_name?: string
          id?: string
          id_number?: string | null
          is_in_custody?: boolean
          receives_allowance?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      employee_documents: {
        Row: {
          company_id: string
          document_label: string | null
          document_type: string
          employee_id: string
          expiry_date: string | null
          file_name: string
          file_size_bytes: number | null
          file_url: string
          id: string
          notes: string | null
          uploaded_at: string
          uploaded_by: string | null
        }
        Insert: {
          company_id: string
          document_label?: string | null
          document_type?: string
          employee_id: string
          expiry_date?: string | null
          file_name: string
          file_size_bytes?: number | null
          file_url: string
          id?: string
          notes?: string | null
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          company_id?: string
          document_label?: string | null
          document_type?: string
          employee_id?: string
          expiry_date?: string | null
          file_name?: string
          file_size_bytes?: number | null
          file_url?: string
          id?: string
          notes?: string | null
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      employee_vehicles: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          license_plate: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          license_plate: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          license_plate?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_vehicles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_vehicles_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_vehicles_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          access_revoked_at: string | null
          aliyah_date: string | null
          attendance_notifications_disabled: boolean
          balances_source: string | null
          balances_updated_at: string | null
          birth_date: string | null
          birthday_calendar_preference: Database["public"]["Enums"]["birthday_calendar_pref"]
          can_remote_punch: boolean
          city: string | null
          company_id: string | null
          contact_sort_order: number | null
          country_of_birth: string | null
          created_at: string
          department: string
          direct_manager_id: string | null
          email: string | null
          employee_code: string
          end_date: string | null
          end_date_recorded_at: string | null
          exclude_from_contacts: boolean
          full_name: string
          gender: string | null
          health_fund_member: boolean | null
          hebrew_birth_day: number | null
          hebrew_birth_month: number | null
          hebrew_birth_year: number | null
          house_number: string | null
          id: string
          id_number: string
          is_israeli_resident: boolean | null
          linked_user_id: string | null
          marital_status: string | null
          offboarding_snapshot: Json | null
          phone: string | null
          po_box: string | null
          postal_code: string | null
          role: string
          sick_balance: number
          start_date: string
          status: Database["public"]["Enums"]["employee_status"]
          street: string | null
          sub_employer_id: string | null
          tracks_attendance: boolean
          updated_at: string
          vacation_balance: number
          work_days: number[]
        }
        Insert: {
          access_revoked_at?: string | null
          aliyah_date?: string | null
          attendance_notifications_disabled?: boolean
          balances_source?: string | null
          balances_updated_at?: string | null
          birth_date?: string | null
          birthday_calendar_preference?: Database["public"]["Enums"]["birthday_calendar_pref"]
          can_remote_punch?: boolean
          city?: string | null
          company_id?: string | null
          contact_sort_order?: number | null
          country_of_birth?: string | null
          created_at?: string
          department: string
          direct_manager_id?: string | null
          email?: string | null
          employee_code: string
          end_date?: string | null
          end_date_recorded_at?: string | null
          exclude_from_contacts?: boolean
          full_name: string
          gender?: string | null
          health_fund_member?: boolean | null
          hebrew_birth_day?: number | null
          hebrew_birth_month?: number | null
          hebrew_birth_year?: number | null
          house_number?: string | null
          id?: string
          id_number: string
          is_israeli_resident?: boolean | null
          linked_user_id?: string | null
          marital_status?: string | null
          offboarding_snapshot?: Json | null
          phone?: string | null
          po_box?: string | null
          postal_code?: string | null
          role: string
          sick_balance?: number
          start_date?: string
          status?: Database["public"]["Enums"]["employee_status"]
          street?: string | null
          sub_employer_id?: string | null
          tracks_attendance?: boolean
          updated_at?: string
          vacation_balance?: number
          work_days?: number[]
        }
        Update: {
          access_revoked_at?: string | null
          aliyah_date?: string | null
          attendance_notifications_disabled?: boolean
          balances_source?: string | null
          balances_updated_at?: string | null
          birth_date?: string | null
          birthday_calendar_preference?: Database["public"]["Enums"]["birthday_calendar_pref"]
          can_remote_punch?: boolean
          city?: string | null
          company_id?: string | null
          contact_sort_order?: number | null
          country_of_birth?: string | null
          created_at?: string
          department?: string
          direct_manager_id?: string | null
          email?: string | null
          employee_code?: string
          end_date?: string | null
          end_date_recorded_at?: string | null
          exclude_from_contacts?: boolean
          full_name?: string
          gender?: string | null
          health_fund_member?: boolean | null
          hebrew_birth_day?: number | null
          hebrew_birth_month?: number | null
          hebrew_birth_year?: number | null
          house_number?: string | null
          id?: string
          id_number?: string
          is_israeli_resident?: boolean | null
          linked_user_id?: string | null
          marital_status?: string | null
          offboarding_snapshot?: Json | null
          phone?: string | null
          po_box?: string | null
          postal_code?: string | null
          role?: string
          sick_balance?: number
          start_date?: string
          status?: Database["public"]["Enums"]["employee_status"]
          street?: string | null
          sub_employer_id?: string | null
          tracks_attendance?: boolean
          updated_at?: string
          vacation_balance?: number
          work_days?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "employees_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_direct_manager_id_fkey"
            columns: ["direct_manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_direct_manager_id_fkey"
            columns: ["direct_manager_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_sub_employer_id_fkey"
            columns: ["sub_employer_id"]
            isOneToOne: false
            referencedRelation: "sub_employers"
            referencedColumns: ["id"]
          },
        ]
      }
      expiry_notifications_sent: {
        Row: {
          asset_id: string
          company_id: string
          expiry_date: string
          field_key: string
          id: string
          sent_at: string
        }
        Insert: {
          asset_id: string
          company_id: string
          expiry_date: string
          field_key?: string
          id?: string
          sent_at?: string
        }
        Update: {
          asset_id?: string
          company_id?: string
          expiry_date?: string
          field_key?: string
          id?: string
          sent_at?: string
        }
        Relationships: []
      }
      geo_address_cache: {
        Row: {
          address: string
          created_at: string
          lat_key: number
          lng_key: number
        }
        Insert: {
          address: string
          created_at?: string
          lat_key: number
          lng_key: number
        }
        Update: {
          address?: string
          created_at?: string
          lat_key?: number
          lng_key?: number
        }
        Relationships: []
      }
      git_lookups_cache: {
        Row: {
          company_id: string
          data: Json
          fetched_at: string
          id: string
          lookup_key: string
          lookup_type: string
        }
        Insert: {
          company_id: string
          data?: Json
          fetched_at?: string
          id?: string
          lookup_key?: string
          lookup_type: string
        }
        Update: {
          company_id?: string
          data?: Json
          fetched_at?: string
          id?: string
          lookup_key?: string
          lookup_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "git_lookups_cache_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      guide_topics: {
        Row: {
          color_key: string
          company_id: string
          created_at: string
          id: string
          is_visible: boolean
          logo_url: string | null
          name: string
          sort_order: number
          topic_type: string
          updated_at: string
        }
        Insert: {
          color_key?: string
          company_id: string
          created_at?: string
          id?: string
          is_visible?: boolean
          logo_url?: string | null
          name: string
          sort_order?: number
          topic_type?: string
          updated_at?: string
        }
        Update: {
          color_key?: string
          company_id?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          logo_url?: string | null
          name?: string
          sort_order?: number
          topic_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guide_topics_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      guides: {
        Row: {
          company_id: string
          content_type: string
          created_at: string
          created_by: string | null
          description: string | null
          file_name: string | null
          id: string
          is_visible: boolean
          resource_url: string
          sort_order: number
          title: string
          topic_id: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          content_type: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_name?: string | null
          id?: string
          is_visible?: boolean
          resource_url: string
          sort_order?: number
          title: string
          topic_id?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          content_type?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_name?: string | null
          id?: string
          is_visible?: boolean
          resource_url?: string
          sort_order?: number
          title?: string
          topic_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guides_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guides_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "guide_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      handover_drafts: {
        Row: {
          company_id: string | null
          has_media: boolean
          key: string
          label: string
          saved_at: string
          saved_by: string | null
          saved_by_name: string | null
          state: Json
        }
        Insert: {
          company_id?: string | null
          has_media?: boolean
          key: string
          label?: string
          saved_at?: string
          saved_by?: string | null
          saved_by_name?: string | null
          state?: Json
        }
        Update: {
          company_id?: string | null
          has_media?: boolean
          key?: string
          label?: string
          saved_at?: string
          saved_by?: string | null
          saved_by_name?: string | null
          state?: Json
        }
        Relationships: [
          {
            foreignKeyName: "handover_drafts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      insurance_payments: {
        Row: {
          amount: number | null
          asset_id: string
          company_id: string
          created_at: string
          due_date: string
          id: string
          note: string | null
          paid_at: string | null
          paid_by: string | null
          reminder_sent_at: string | null
        }
        Insert: {
          amount?: number | null
          asset_id: string
          company_id: string
          created_at?: string
          due_date: string
          id?: string
          note?: string | null
          paid_at?: string | null
          paid_by?: string | null
          reminder_sent_at?: string | null
        }
        Update: {
          amount?: number | null
          asset_id?: string
          company_id?: string
          created_at?: string
          due_date?: string
          id?: string
          note?: string | null
          paid_at?: string | null
          paid_by?: string | null
          reminder_sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "insurance_payments_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      it_tickets: {
        Row: {
          assigned_to: string | null
          attachments: Json
          checklist: Json | null
          company_id: string | null
          contact_phone: string | null
          created_at: string
          description: string | null
          employee_id: string
          external_source: string
          git_sernum: string | null
          git_site_code: string | null
          git_sservname: string | null
          git_sync_error: string | null
          git_sync_status: string
          git_synced_at: string | null
          id: string
          it_forwards: Json
          location: string | null
          mesimon_sent_at: string | null
          mesimon_sent_by: string | null
          mesimon_task_id: string | null
          mesimon_task_url: string | null
          priority: Database["public"]["Enums"]["ticket_priority"]
          related_asset_id: string | null
          replies: Json
          resolved_at: string | null
          resolved_by: string | null
          sla_deadline: string | null
          status: Database["public"]["Enums"]["ticket_status"]
          subject_category: string | null
          ticket_code: string
          ticket_type: Database["public"]["Enums"]["ticket_type"]
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          attachments?: Json
          checklist?: Json | null
          company_id?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          employee_id: string
          external_source?: string
          git_sernum?: string | null
          git_site_code?: string | null
          git_sservname?: string | null
          git_sync_error?: string | null
          git_sync_status?: string
          git_synced_at?: string | null
          id?: string
          it_forwards?: Json
          location?: string | null
          mesimon_sent_at?: string | null
          mesimon_sent_by?: string | null
          mesimon_task_id?: string | null
          mesimon_task_url?: string | null
          priority?: Database["public"]["Enums"]["ticket_priority"]
          related_asset_id?: string | null
          replies?: Json
          resolved_at?: string | null
          resolved_by?: string | null
          sla_deadline?: string | null
          status?: Database["public"]["Enums"]["ticket_status"]
          subject_category?: string | null
          ticket_code: string
          ticket_type: Database["public"]["Enums"]["ticket_type"]
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          attachments?: Json
          checklist?: Json | null
          company_id?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          employee_id?: string
          external_source?: string
          git_sernum?: string | null
          git_site_code?: string | null
          git_sservname?: string | null
          git_sync_error?: string | null
          git_sync_status?: string
          git_synced_at?: string | null
          id?: string
          it_forwards?: Json
          location?: string | null
          mesimon_sent_at?: string | null
          mesimon_sent_by?: string | null
          mesimon_task_id?: string | null
          mesimon_task_url?: string | null
          priority?: Database["public"]["Enums"]["ticket_priority"]
          related_asset_id?: string | null
          replies?: Json
          resolved_at?: string | null
          resolved_by?: string | null
          sla_deadline?: string | null
          status?: Database["public"]["Enums"]["ticket_status"]
          subject_category?: string | null
          ticket_code?: string
          ticket_type?: Database["public"]["Enums"]["ticket_type"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "it_tickets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_tickets_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_tickets_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "it_tickets_related_asset_id_fkey"
            columns: ["related_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_base: {
        Row: {
          category: string | null
          company_id: string | null
          content: string | null
          created_at: string
          created_by: string | null
          department_id: string | null
          description: string | null
          file_url: string | null
          id: string
          is_visible: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          company_id?: string | null
          content?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          file_url?: string | null
          id?: string
          is_visible?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          company_id?: string | null
          content?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          description?: string | null
          file_url?: string | null
          id?: string
          is_visible?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_base_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_base_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "procedure_departments"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          attachment_url: string | null
          company_id: string
          created_at: string
          employee_id: string
          end_date: string | null
          id: string
          manager_id: string | null
          manager_note: string | null
          manager_notified_at: string | null
          payroll_notified_at: string | null
          reason: string | null
          request_type: Database["public"]["Enums"]["leave_request_type"]
          reviewed_at: string | null
          reviewed_by: string | null
          signed_pdf_url: string | null
          start_date: string
          status: Database["public"]["Enums"]["leave_request_status"]
          total_days: number | null
          updated_at: string
        }
        Insert: {
          attachment_url?: string | null
          company_id: string
          created_at?: string
          employee_id: string
          end_date?: string | null
          id?: string
          manager_id?: string | null
          manager_note?: string | null
          manager_notified_at?: string | null
          payroll_notified_at?: string | null
          reason?: string | null
          request_type: Database["public"]["Enums"]["leave_request_type"]
          reviewed_at?: string | null
          reviewed_by?: string | null
          signed_pdf_url?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["leave_request_status"]
          total_days?: number | null
          updated_at?: string
        }
        Update: {
          attachment_url?: string | null
          company_id?: string
          created_at?: string
          employee_id?: string
          end_date?: string | null
          id?: string
          manager_id?: string | null
          manager_note?: string | null
          manager_notified_at?: string | null
          payroll_notified_at?: string | null
          reason?: string | null
          request_type?: Database["public"]["Enums"]["leave_request_type"]
          reviewed_at?: string | null
          reviewed_by?: string | null
          signed_pdf_url?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["leave_request_status"]
          total_days?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
        ]
      }
      offboarding_forms: {
        Row: {
          attached_document_url: string | null
          company_id: string
          created_at: string
          created_by: string | null
          employee_id: string
          end_date: string | null
          form_index: number
          form_snapshot: Json
          id: string
          it_ticket_id: string | null
          pdf_url: string | null
          sign_token: string
          signature_data: string | null
          signed_at: string | null
          status: string
        }
        Insert: {
          attached_document_url?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          employee_id: string
          end_date?: string | null
          form_index?: number
          form_snapshot?: Json
          id?: string
          it_ticket_id?: string | null
          pdf_url?: string | null
          sign_token?: string
          signature_data?: string | null
          signed_at?: string | null
          status?: string
        }
        Update: {
          attached_document_url?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          employee_id?: string
          end_date?: string | null
          form_index?: number
          form_snapshot?: Json
          id?: string
          it_ticket_id?: string | null
          pdf_url?: string | null
          sign_token?: string
          signature_data?: string | null
          signed_at?: string | null
          status?: string
        }
        Relationships: []
      }
      offboarding_items: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          item_type: string
          notes: string | null
          owner_role: string
          process_id: string
          ref_id: string | null
          signed_document_id: string | null
          status: string
          title: string
        }
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          item_type: string
          notes?: string | null
          owner_role: string
          process_id: string
          ref_id?: string | null
          signed_document_id?: string | null
          status?: string
          title: string
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          item_type?: string
          notes?: string | null
          owner_role?: string
          process_id?: string
          ref_id?: string | null
          signed_document_id?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "offboarding_items_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "offboarding_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offboarding_items_signed_document_id_fkey"
            columns: ["signed_document_id"]
            isOneToOne: false
            referencedRelation: "signed_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      offboarding_processes: {
        Row: {
          company_id: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          last_working_day: string
          pdf_url: string | null
          status: string
          updated_at: string
        }
        Insert: {
          company_id: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          last_working_day: string
          pdf_url?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          last_working_day?: string
          pdf_url?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      onboarding_items: {
        Row: {
          asset_id: string | null
          asset_prior_owner_id: string | null
          assigned_at: string | null
          catalog_ref_id: string | null
          completed_at: string | null
          completed_by: string | null
          completion_note: string | null
          created_at: string
          fulfillment_type: string | null
          id: string
          item_type: string
          notes: string | null
          owner_role: string
          process_id: string
          selected_group_id: string | null
          selected_model_id: string | null
          status: string
          title: string
        }
        Insert: {
          asset_id?: string | null
          asset_prior_owner_id?: string | null
          assigned_at?: string | null
          catalog_ref_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          completion_note?: string | null
          created_at?: string
          fulfillment_type?: string | null
          id?: string
          item_type?: string
          notes?: string | null
          owner_role?: string
          process_id: string
          selected_group_id?: string | null
          selected_model_id?: string | null
          status?: string
          title: string
        }
        Update: {
          asset_id?: string | null
          asset_prior_owner_id?: string | null
          assigned_at?: string | null
          catalog_ref_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          completion_note?: string | null
          created_at?: string
          fulfillment_type?: string | null
          id?: string
          item_type?: string
          notes?: string | null
          owner_role?: string
          process_id?: string
          selected_group_id?: string | null
          selected_model_id?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_items_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_items_asset_prior_owner_id_fkey"
            columns: ["asset_prior_owner_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_items_asset_prior_owner_id_fkey"
            columns: ["asset_prior_owner_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_items_catalog_ref_id_fkey"
            columns: ["catalog_ref_id"]
            isOneToOne: false
            referencedRelation: "asset_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_items_process_id_fkey"
            columns: ["process_id"]
            isOneToOne: false
            referencedRelation: "onboarding_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_items_selected_group_id_fkey"
            columns: ["selected_group_id"]
            isOneToOne: false
            referencedRelation: "asset_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_items_selected_model_id_fkey"
            columns: ["selected_model_id"]
            isOneToOne: false
            referencedRelation: "asset_group_models"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_processes: {
        Row: {
          access_picks: Json | null
          audit_log: Json
          company_id: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          it_ticket_id: string | null
          pdf_url: string | null
          protocol_version: number
          sent_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          access_picks?: Json | null
          audit_log?: Json
          company_id: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          it_ticket_id?: string | null
          pdf_url?: string | null
          protocol_version?: number
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          access_picks?: Json | null
          audit_log?: Json
          company_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          it_ticket_id?: string | null
          pdf_url?: string | null
          protocol_version?: number
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_processes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_processes_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_processes_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
        ]
      }
      payslip_batches: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          failed_count: number
          id: string
          matched_count: number
          notes: string | null
          original_filename: string | null
          period_month: number
          period_year: number
          status: string
          total_pages: number
          unmatched_count: number
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          failed_count?: number
          id?: string
          matched_count?: number
          notes?: string | null
          original_filename?: string | null
          period_month: number
          period_year: number
          status?: string
          total_pages?: number
          unmatched_count?: number
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          failed_count?: number
          id?: string
          matched_count?: number
          notes?: string | null
          original_filename?: string | null
          period_month?: number
          period_year?: number
          status?: string
          total_pages?: number
          unmatched_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "payslip_batches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      payslips: {
        Row: {
          batch_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          employee_id: string | null
          employee_name_detected: string | null
          extraction_notes: string | null
          extraction_status: string
          gross_salary: number | null
          id: string
          id_number_detected: string | null
          net_salary: number | null
          page_indices: number[] | null
          pdf_url: string | null
          period_month: number
          period_year: number
          sick_balance: number | null
          source_pdf_url: string | null
          vacation_balance: number | null
          work_days: number | null
          work_days_num: number | null
          work_hours: number | null
        }
        Insert: {
          batch_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          employee_id?: string | null
          employee_name_detected?: string | null
          extraction_notes?: string | null
          extraction_status?: string
          gross_salary?: number | null
          id?: string
          id_number_detected?: string | null
          net_salary?: number | null
          page_indices?: number[] | null
          pdf_url?: string | null
          period_month: number
          period_year: number
          sick_balance?: number | null
          source_pdf_url?: string | null
          vacation_balance?: number | null
          work_days?: number | null
          work_days_num?: number | null
          work_hours?: number | null
        }
        Update: {
          batch_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          employee_id?: string | null
          employee_name_detected?: string | null
          extraction_notes?: string | null
          extraction_status?: string
          gross_salary?: number | null
          id?: string
          id_number_detected?: string | null
          net_salary?: number | null
          page_indices?: number[] | null
          pdf_url?: string | null
          period_month?: number
          period_year?: number
          sick_balance?: number | null
          source_pdf_url?: string | null
          vacation_balance?: number | null
          work_days?: number | null
          work_days_num?: number | null
          work_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payslips_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "payslip_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
        ]
      }
      permission_audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          after_value: Json | null
          before_value: Json | null
          company_id: string | null
          created_at: string
          details: string | null
          id: string
          target_employee_id: string | null
          target_user_id: string | null
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          after_value?: Json | null
          before_value?: Json | null
          company_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          target_employee_id?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          after_value?: Json | null
          before_value?: Json | null
          company_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          target_employee_id?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      permission_group_members: {
        Row: {
          added_by: string | null
          company_id: string
          created_at: string
          group_id: string
          id: string
          user_id: string
        }
        Insert: {
          added_by?: string | null
          company_id: string
          created_at?: string
          group_id: string
          id?: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          company_id?: string
          created_at?: string
          group_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "permission_group_members_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permission_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "permission_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      permission_groups: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          roles: Database["public"]["Enums"]["app_role"][]
          system_key: Database["public"]["Enums"]["app_role"] | null
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          roles?: Database["public"]["Enums"]["app_role"][]
          system_key?: Database["public"]["Enums"]["app_role"] | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          roles?: Database["public"]["Enums"]["app_role"][]
          system_key?: Database["public"]["Enums"]["app_role"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "permission_groups_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_contacts: {
        Row: {
          company_id: string | null
          created_at: string
          department: string
          email: string | null
          id: string
          name: string
          phone: string
          role: string
          sort_order: number
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          department: string
          email?: string | null
          id?: string
          name: string
          phone: string
          role: string
          sort_order?: number
        }
        Update: {
          company_id?: string | null
          created_at?: string
          department?: string
          email?: string | null
          id?: string
          name?: string
          phone?: string
          role?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "portal_contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_links: {
        Row: {
          company_id: string | null
          created_at: string
          id: string
          label: string
          sort_order: number
          url: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          id?: string
          label: string
          sort_order?: number
          url: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          id?: string
          label?: string
          sort_order?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_links_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      procedure_departments: {
        Row: {
          company_id: string
          created_at: string
          id: string
          is_visible: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          is_visible?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "procedure_departments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          system_role: Database["public"]["Enums"]["system_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          system_role?: Database["public"]["Enums"]["system_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          system_role?: Database["public"]["Enums"]["system_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      role_templates: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          default_items: Json
          department: string | null
          id: string
          role_name: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          default_items?: Json
          department?: string | null
          id?: string
          role_name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          default_items?: Json
          department?: string | null
          id?: string
          role_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      signed_documents: {
        Row: {
          asset_id: string | null
          attached_doc_url: string | null
          company_id: string
          created_at: string
          employee_id: string | null
          employee_signature: string | null
          form_snapshot: Json
          id: string
          issued_at: string
          issuer_signature: string | null
          method: string
          notes: string | null
          pdf_url: string | null
          protocol_type: string
          returned_at: string | null
          signed_by: string | null
          training_id: string | null
        }
        Insert: {
          asset_id?: string | null
          attached_doc_url?: string | null
          company_id: string
          created_at?: string
          employee_id?: string | null
          employee_signature?: string | null
          form_snapshot?: Json
          id?: string
          issued_at?: string
          issuer_signature?: string | null
          method?: string
          notes?: string | null
          pdf_url?: string | null
          protocol_type: string
          returned_at?: string | null
          signed_by?: string | null
          training_id?: string | null
        }
        Update: {
          asset_id?: string | null
          attached_doc_url?: string | null
          company_id?: string
          created_at?: string
          employee_id?: string | null
          employee_signature?: string | null
          form_snapshot?: Json
          id?: string
          issued_at?: string
          issuer_signature?: string | null
          method?: string
          notes?: string | null
          pdf_url?: string | null
          protocol_type?: string
          returned_at?: string | null
          signed_by?: string | null
          training_id?: string | null
        }
        Relationships: []
      }
      site_containers: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name: string
          site_id: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name: string
          site_id: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
          site_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_containers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "site_containers_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      sites: {
        Row: {
          address: string | null
          company_id: string
          contact_name: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          company_id: string
          contact_name?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          company_id?: string
          contact_name?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sites_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sla_settings: {
        Row: {
          company_id: string
          created_at: string
          id: string
          notify_on_breach: boolean
          priority: string
          subject_category: string
          target_hours: number
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          notify_on_breach?: boolean
          priority: string
          subject_category: string
          target_hours?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          notify_on_breach?: boolean
          priority?: string
          subject_category?: string
          target_hours?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sla_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sub_employers: {
        Row: {
          address: string | null
          city: string | null
          company_id: string
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          legal_name: string
          phone: string | null
          postal_code: string | null
          tax_id: string
          updated_at: string
          withholding_file_number: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          company_id: string
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          legal_name: string
          phone?: string | null
          postal_code?: string | null
          tax_id: string
          updated_at?: string
          withholding_file_number?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          company_id?: string
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          legal_name?: string
          phone?: string | null
          postal_code?: string | null
          tax_id?: string
          updated_at?: string
          withholding_file_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sub_employers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          company_id: string
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          kind: string
          name: string
          notes: string | null
          phone: string | null
        }
        Insert: {
          company_id: string
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          name: string
          notes?: string | null
          phone?: string | null
        }
        Update: {
          company_id?: string
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          name?: string
          notes?: string | null
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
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
      system_access_grants: {
        Row: {
          company_id: string
          created_at: string
          dispatch_ticket_id: string | null
          dispatched_at: string | null
          effective_from: string
          employee_id: string
          executed_at: string | null
          executed_by: string | null
          executed_by_name: string | null
          external_username: string | null
          group_id: string | null
          id: string
          note: string | null
          rejection_reason: string | null
          request_id: string
          resource_id: string | null
          revoke_dispatch_ticket_id: string | null
          revoke_dispatched_at: string | null
          revoke_due_at: string | null
          revoke_note: string | null
          revoke_request_id: string | null
          revoked_at: string | null
          revoked_by: string | null
          revoked_by_name: string | null
          status: string
          system_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          dispatch_ticket_id?: string | null
          dispatched_at?: string | null
          effective_from: string
          employee_id: string
          executed_at?: string | null
          executed_by?: string | null
          executed_by_name?: string | null
          external_username?: string | null
          group_id?: string | null
          id?: string
          note?: string | null
          rejection_reason?: string | null
          request_id: string
          resource_id?: string | null
          revoke_dispatch_ticket_id?: string | null
          revoke_dispatched_at?: string | null
          revoke_due_at?: string | null
          revoke_note?: string | null
          revoke_request_id?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          revoked_by_name?: string | null
          status?: string
          system_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          dispatch_ticket_id?: string | null
          dispatched_at?: string | null
          effective_from?: string
          employee_id?: string
          executed_at?: string | null
          executed_by?: string | null
          executed_by_name?: string | null
          external_username?: string | null
          group_id?: string | null
          id?: string
          note?: string | null
          rejection_reason?: string | null
          request_id?: string
          resource_id?: string | null
          revoke_dispatch_ticket_id?: string | null
          revoke_dispatched_at?: string | null
          revoke_due_at?: string | null
          revoke_note?: string | null
          revoke_request_id?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          revoked_by_name?: string | null
          status?: string
          system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_access_grants_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_grants_dispatch_ticket_id_fkey"
            columns: ["dispatch_ticket_id"]
            isOneToOne: false
            referencedRelation: "it_tickets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_grants_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_grants_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_grants_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "system_access_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_grants_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "system_access_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_grants_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "system_access_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_grants_revoke_dispatch_ticket_id_fkey"
            columns: ["revoke_dispatch_ticket_id"]
            isOneToOne: false
            referencedRelation: "it_tickets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_grants_revoke_request_id_fkey"
            columns: ["revoke_request_id"]
            isOneToOne: false
            referencedRelation: "system_access_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_grants_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "system_access_systems"
            referencedColumns: ["id"]
          },
        ]
      }
      system_access_group_resources: {
        Row: {
          company_id: string
          group_id: string
          level: string
          resource_id: string
        }
        Insert: {
          company_id: string
          group_id: string
          level?: string
          resource_id: string
        }
        Update: {
          company_id?: string
          group_id?: string
          level?: string
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_access_group_resources_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "system_access_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_group_resources_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "system_access_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      system_access_groups: {
        Row: {
          company_id: string
          created_at: string
          description: string | null
          external_name: string | null
          id: string
          is_active: boolean
          name: string
          system_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          description?: string | null
          external_name?: string | null
          id?: string
          is_active?: boolean
          name: string
          system_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string | null
          external_name?: string | null
          id?: string
          is_active?: boolean
          name?: string
          system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_access_groups_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "system_access_systems"
            referencedColumns: ["id"]
          },
        ]
      }
      system_access_requests: {
        Row: {
          company_id: string
          completed_at: string | null
          employee_id: string
          hub_ticket_id: string | null
          id: string
          kind: string
          note: string | null
          onboarding_process_id: string | null
          requested_at: string
          requested_by: string
          requested_by_name: string
          status: string
        }
        Insert: {
          company_id: string
          completed_at?: string | null
          employee_id: string
          hub_ticket_id?: string | null
          id?: string
          kind?: string
          note?: string | null
          onboarding_process_id?: string | null
          requested_at?: string
          requested_by: string
          requested_by_name: string
          status?: string
        }
        Update: {
          company_id?: string
          completed_at?: string | null
          employee_id?: string
          hub_ticket_id?: string | null
          id?: string
          kind?: string
          note?: string | null
          onboarding_process_id?: string | null
          requested_at?: string
          requested_by?: string
          requested_by_name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_access_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_requests_hub_ticket_id_fkey"
            columns: ["hub_ticket_id"]
            isOneToOne: false
            referencedRelation: "it_tickets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_requests_onboarding_process_id_fkey"
            columns: ["onboarding_process_id"]
            isOneToOne: false
            referencedRelation: "onboarding_processes"
            referencedColumns: ["id"]
          },
        ]
      }
      system_access_resources: {
        Row: {
          company_id: string
          created_at: string
          external_ref: string | null
          id: string
          is_active: boolean
          missing_since: string | null
          name: string
          parent_id: string | null
          path: string
          sort_order: number
          system_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          external_ref?: string | null
          id?: string
          is_active?: boolean
          missing_since?: string | null
          name: string
          parent_id?: string | null
          path: string
          sort_order?: number
          system_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          external_ref?: string | null
          id?: string
          is_active?: boolean
          missing_since?: string | null
          name?: string
          parent_id?: string | null
          path?: string
          sort_order?: number
          system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_access_resources_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "system_access_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_access_resources_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "system_access_systems"
            referencedColumns: ["id"]
          },
        ]
      }
      system_access_scan_keys: {
        Row: {
          created_at: string
          created_by: string | null
          system_id: string
          token_hash: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          system_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          system_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_access_scan_keys_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: true
            referencedRelation: "system_access_systems"
            referencedColumns: ["id"]
          },
        ]
      }
      system_access_systems: {
        Row: {
          company_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          owner_role: Database["public"]["Enums"]["app_role"]
          owner_user_id: string | null
          provisioning: string
          resource_label: string
          scan_agent: string | null
          scan_last_at: string | null
          scan_last_result: Json | null
          sort_order: number
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          owner_role?: Database["public"]["Enums"]["app_role"]
          owner_user_id?: string | null
          provisioning?: string
          resource_label?: string
          scan_agent?: string | null
          scan_last_at?: string | null
          scan_last_result?: Json | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          owner_role?: Database["public"]["Enums"]["app_role"]
          owner_user_id?: string | null
          provisioning?: string
          resource_label?: string
          scan_agent?: string | null
          scan_last_at?: string | null
          scan_last_result?: Json | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_access_systems_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      tax_form_101: {
        Row: {
          access_token: string | null
          company_id: string
          created_at: string
          created_by: string | null
          employee_id: string
          form_data: Json
          id: string
          pdf_url: string | null
          sent_at: string | null
          sent_to: string[] | null
          signature_data: string | null
          signed_at: string | null
          status: string
          sub_employer_id: string | null
          tax_year: number
          token_expires_at: string | null
          updated_at: string
        }
        Insert: {
          access_token?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          employee_id: string
          form_data?: Json
          id?: string
          pdf_url?: string | null
          sent_at?: string | null
          sent_to?: string[] | null
          signature_data?: string | null
          signed_at?: string | null
          status?: string
          sub_employer_id?: string | null
          tax_year: number
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          employee_id?: string
          form_data?: Json
          id?: string
          pdf_url?: string | null
          sent_at?: string | null
          sent_to?: string[] | null
          signature_data?: string | null
          signed_at?: string | null
          status?: string
          sub_employer_id?: string | null
          tax_year?: number
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tax_form_101_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tax_form_101_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tax_form_101_sub_employer_id_fkey"
            columns: ["sub_employer_id"]
            isOneToOne: false
            referencedRelation: "sub_employers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_company_access: {
        Row: {
          company_id: string
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_company_access_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_dashboard_prefs: {
        Row: {
          hidden: string[]
          order: string[]
          updated_at: string
          user_id: string
          wide: string[]
        }
        Insert: {
          hidden?: string[]
          order?: string[]
          updated_at?: string
          user_id: string
          wide?: string[]
        }
        Update: {
          hidden?: string[]
          order?: string[]
          updated_at?: string
          user_id?: string
          wide?: string[]
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicle_quotes: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          delivery_date: string | null
          extracted: Json | null
          file_path: string | null
          id: string
          includes: string | null
          km_per_year: number | null
          model: string | null
          monthly_price: number | null
          notes: string | null
          period_months: number | null
          request_id: string
          supplier_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          delivery_date?: string | null
          extracted?: Json | null
          file_path?: string | null
          id?: string
          includes?: string | null
          km_per_year?: number | null
          model?: string | null
          monthly_price?: number | null
          notes?: string | null
          period_months?: number | null
          request_id: string
          supplier_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          delivery_date?: string | null
          extracted?: Json | null
          file_path?: string | null
          id?: string
          includes?: string | null
          km_per_year?: number | null
          model?: string | null
          monthly_price?: number | null
          notes?: string | null
          period_months?: number | null
          request_id?: string
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_quotes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "vehicle_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_quotes_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_requests: {
        Row: {
          asset_id: string | null
          chosen_quote_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          created_by_name: string | null
          delivered_at: string | null
          desired_date: string | null
          employee_id: string
          id: string
          onboarding_item_id: string | null
          ordered_at: string | null
          period_months: number
          preferences: Json
          quote_body: string | null
          quote_subject: string | null
          quotes_requested_at: string | null
          requested_supplier_ids: string[]
          status: string
          tier_id: string | null
          updated_at: string
        }
        Insert: {
          asset_id?: string | null
          chosen_quote_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          delivered_at?: string | null
          desired_date?: string | null
          employee_id: string
          id?: string
          onboarding_item_id?: string | null
          ordered_at?: string | null
          period_months?: number
          preferences?: Json
          quote_body?: string | null
          quote_subject?: string | null
          quotes_requested_at?: string | null
          requested_supplier_ids?: string[]
          status?: string
          tier_id?: string | null
          updated_at?: string
        }
        Update: {
          asset_id?: string | null
          chosen_quote_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          delivered_at?: string | null
          desired_date?: string | null
          employee_id?: string
          id?: string
          onboarding_item_id?: string | null
          ordered_at?: string | null
          period_months?: number
          preferences?: Json
          quote_body?: string | null
          quote_subject?: string | null
          quotes_requested_at?: string | null
          requested_supplier_ids?: string[]
          status?: string
          tier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_requests_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_requests_chosen_quote_fkey"
            columns: ["chosen_quote_id"]
            isOneToOne: false
            referencedRelation: "vehicle_quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_requests_onboarding_item_id_fkey"
            columns: ["onboarding_item_id"]
            isOneToOne: false
            referencedRelation: "onboarding_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_requests_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "vehicle_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_subscriptions: {
        Row: {
          asset_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          employee_vehicle_id: string | null
          id: string
          notes: string | null
          provider: string
          start_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          asset_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          employee_vehicle_id?: string | null
          id?: string
          notes?: string | null
          provider: string
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          asset_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          employee_vehicle_id?: string | null
          id?: string
          notes?: string | null
          provider?: string
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_subscriptions_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_subscriptions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_subscriptions_employee_vehicle_id_fkey"
            columns: ["employee_vehicle_id"]
            isOneToOne: false
            referencedRelation: "employee_vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_tier_roles: {
        Row: {
          company_id: string
          department: string | null
          id: string
          role_name: string
          tier_id: string
        }
        Insert: {
          company_id: string
          department?: string | null
          id?: string
          role_name: string
          tier_id: string
        }
        Update: {
          company_id?: string
          department?: string | null
          id?: string
          role_name?: string
          tier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_tier_roles_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "vehicle_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_tiers: {
        Row: {
          allowed_models: string | null
          company_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          level: number
          monthly_cap: number | null
          name: string
        }
        Insert: {
          allowed_models?: string | null
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          level?: number
          monthly_cap?: number | null
          name: string
        }
        Update: {
          allowed_models?: string | null
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          level?: number
          monthly_cap?: number | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_tiers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      employees_public: {
        Row: {
          company_id: string | null
          created_at: string | null
          department: string | null
          direct_manager_id: string | null
          employee_code: string | null
          end_date: string | null
          full_name: string | null
          id: string | null
          linked_user_id: string | null
          role: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["employee_status"] | null
          updated_at: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          department?: string | null
          direct_manager_id?: string | null
          employee_code?: string | null
          end_date?: string | null
          full_name?: string | null
          id?: string | null
          linked_user_id?: string | null
          role?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["employee_status"] | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          department?: string | null
          direct_manager_id?: string | null
          employee_code?: string | null
          end_date?: string | null
          full_name?: string | null
          id?: string | null
          linked_user_id?: string | null
          role?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["employee_status"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_direct_manager_id_fkey"
            columns: ["direct_manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_direct_manager_id_fkey"
            columns: ["direct_manager_id"]
            isOneToOne: false
            referencedRelation: "employees_public"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_own_punch: {
        Args: { _direction: string; _punch_at: string }
        Returns: {
          company_id: string
          created_at: string
          direction: string
          edited_at: string | null
          edited_by: string | null
          employee_code_raw: string
          employee_id: string | null
          geo_address: string | null
          id: string
          processed_at: string | null
          processed_by: string | null
          punch_at: string
          raw_payload: Json | null
          source: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "attendance_punches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      add_own_remote_punch: {
        Args: {
          _direction: string
          _geo?: Json
          _note?: string
          _signature?: string
          _user_agent?: string
        }
        Returns: {
          company_id: string
          created_at: string
          direction: string
          edited_at: string | null
          edited_by: string | null
          employee_code_raw: string
          employee_id: string | null
          geo_address: string | null
          id: string
          processed_at: string | null
          processed_by: string | null
          punch_at: string
          raw_payload: Json | null
          source: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "attendance_punches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_assignable_roles: {
        Args: never
        Returns: Database["public"]["Enums"]["app_role"][]
      }
      admin_edit_punch_time: {
        Args: { _new_punch_at: string; _punch_id: string }
        Returns: {
          company_id: string
          created_at: string
          direction: string
          edited_at: string | null
          edited_by: string | null
          employee_code_raw: string
          employee_id: string | null
          geo_address: string | null
          id: string
          processed_at: string | null
          processed_by: string | null
          punch_at: string
          raw_payload: Json | null
          source: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "attendance_punches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      apply_attendance_correction: {
        Args: { _correction_id: string }
        Returns: undefined
      }
      apply_attendance_day_leave: {
        Args: {
          _actor: string
          _attachment: string
          _day: string
          _employee_id: string
          _reason: string
          _type: Database["public"]["Enums"]["leave_request_type"]
        }
        Returns: undefined
      }
      attendance_report_visible_employee_ids: {
        Args: { _company_id: string }
        Returns: {
          employee_id: string
        }[]
      }
      can_manage_announcements: {
        Args: { _company_id: string; _user_id: string }
        Returns: boolean
      }
      can_manage_group_members: {
        Args: { _company_id: string }
        Returns: boolean
      }
      can_manage_permission_groups: {
        Args: { _company_id: string }
        Returns: boolean
      }
      can_view_permission_audit: {
        Args: { _company_id: string }
        Returns: boolean
      }
      cancel_offboarding: {
        Args: { _employee_id: string }
        Returns: {
          access_revoked_at: string | null
          aliyah_date: string | null
          attendance_notifications_disabled: boolean
          balances_source: string | null
          balances_updated_at: string | null
          birth_date: string | null
          birthday_calendar_preference: Database["public"]["Enums"]["birthday_calendar_pref"]
          can_remote_punch: boolean
          city: string | null
          company_id: string | null
          contact_sort_order: number | null
          country_of_birth: string | null
          created_at: string
          department: string
          direct_manager_id: string | null
          email: string | null
          employee_code: string
          end_date: string | null
          end_date_recorded_at: string | null
          exclude_from_contacts: boolean
          full_name: string
          gender: string | null
          health_fund_member: boolean | null
          hebrew_birth_day: number | null
          hebrew_birth_month: number | null
          hebrew_birth_year: number | null
          house_number: string | null
          id: string
          id_number: string
          is_israeli_resident: boolean | null
          linked_user_id: string | null
          marital_status: string | null
          offboarding_snapshot: Json | null
          phone: string | null
          po_box: string | null
          postal_code: string | null
          role: string
          sick_balance: number
          start_date: string
          status: Database["public"]["Enums"]["employee_status"]
          street: string | null
          sub_employer_id: string | null
          tracks_attendance: boolean
          updated_at: string
          vacation_balance: number
          work_days: number[]
        }
        SetofOptions: {
          from: "*"
          to: "employees"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      claim_employee_for_current_user: { Args: never; Returns: boolean }
      classify_existing_punches: {
        Args: { _company_id: string }
        Returns: number
      }
      complete_offboarding_item: {
        Args: {
          _item_id: string
          _notes?: string
          _signed_document_id?: string
        }
        Returns: {
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          item_type: string
          notes: string | null
          owner_role: string
          process_id: string
          ref_id: string | null
          signed_document_id: string | null
          status: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "offboarding_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_onboarding_item: {
        Args: { _done: boolean; _item_id: string; _note?: string }
        Returns: {
          asset_id: string | null
          asset_prior_owner_id: string | null
          assigned_at: string | null
          catalog_ref_id: string | null
          completed_at: string | null
          completed_by: string | null
          completion_note: string | null
          created_at: string
          fulfillment_type: string | null
          id: string
          item_type: string
          notes: string | null
          owner_role: string
          process_id: string
          selected_group_id: string | null
          selected_model_id: string | null
          status: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "onboarding_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      confirm_my_attendance_month: {
        Args: { _month: string }
        Returns: {
          approved_at: string | null
          approved_by: string | null
          company_id: string
          created_at: string
          employee_confirmed_at: string | null
          employee_id: string
          id: string
          month: string
          sent_at: string | null
          sent_by: string | null
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "attendance_month_reports"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_offboarding_checklist: {
        Args: { _process_id: string }
        Returns: number
      }
      create_system_access_revocation: {
        Args: {
          _actor: string
          _due_at: string
          _emp: Database["public"]["Tables"]["employees"]["Row"]
          _grant_ids: string[]
          _note: string
        }
        Returns: Json
      }
      create_system_access_scan_token: {
        Args: { _system_id: string }
        Returns: string
      }
      delete_company_cascade: {
        Args: { _company_id: string }
        Returns: undefined
      }
      dispatch_system_access: {
        Args: { _grant_ids: string[]; _note?: string }
        Returns: Json
      }
      edit_own_punch_time: {
        Args: { _new_punch_at: string; _punch_id: string }
        Returns: {
          company_id: string
          created_at: string
          direction: string
          edited_at: string | null
          edited_by: string | null
          employee_code_raw: string
          employee_id: string | null
          geo_address: string | null
          id: string
          processed_at: string | null
          processed_by: string | null
          punch_at: string
          raw_payload: Json | null
          source: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "attendance_punches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      finalize_expired_offboarding: { Args: never; Returns: number }
      find_birthdays_by_range: {
        Args: {
          _company_id: string
          _from_day: number
          _from_month: number
          _to_day: number
          _to_month: number
        }
        Returns: {
          birth_date: string
          birth_day: number
          birth_month: number
          department: string
          employee_code: string
          full_name: string
          id: string
          role: string
        }[]
      }
      fleet_can_manage: { Args: { _company_id: string }; Returns: boolean }
      fleet_can_view: { Args: { _company_id: string }; Returns: boolean }
      gen_handover_short_code: { Args: never; Returns: string }
      get_attendance_agent_status: {
        Args: { _company_id: string }
        Returns: {
          agent_version: string
          clock_ip: string
          clock_reachable: boolean
          device_key: string
          last_error: string
          last_seen_at: string
          last_success_at: string
        }[]
      }
      get_attendance_flow_stats: {
        Args: { _company_id: string }
        Returns: {
          count_5min: number
          count_hour: number
          count_today: number
          last_punch_at: string
        }[]
      }
      get_attendance_gaps: {
        Args: { _company_id: string; _from: string; _to: string }
        Returns: {
          email: string
          employee_id: string
          full_name: string
          gap_date: string
          gap_type: string
          punch_count: number
          punch_times: string
        }[]
      }
      get_attendance_location_report: {
        Args: {
          _company_id: string
          _employee_id?: string
          _from: string
          _to: string
        }
        Returns: {
          accuracy: number
          department: string
          direction: string
          employee_code: string
          employee_id: string
          full_name: string
          geo_address: string
          lat: number
          lng: number
          punch_at: string
          punch_id: string
          source: string
        }[]
      }
      get_company_birthdays: {
        Args: { _company_id: string }
        Returns: {
          birth_date: string
          birthday_calendar_preference: Database["public"]["Enums"]["birthday_calendar_pref"]
          full_name: string
          hebrew_birth_day: number
          hebrew_birth_month: number
          hebrew_birth_year: number
          id: string
        }[]
      }
      get_company_contacts: {
        Args: { _company_id: string }
        Returns: {
          contact_sort_order: number
          department: string
          email: string
          full_name: string
          id: string
          phone: string
          role: string
        }[]
      }
      get_company_routing_emails: {
        Args: { _company_id: string }
        Returns: {
          expiry_notification_emails: string
          hr_emails: string
          it_emails: string
          operations_emails: string
          payroll_emails: string
          secretariat_emails: string
        }[]
      }
      get_daily_missing_punches: {
        Args: { _target_date: string }
        Returns: {
          company_id: string
          company_name: string
          email: string
          employee_id: string
          full_name: string
          gap_type: string
          punch_count: number
          punch_times: string
        }[]
      }
      get_employee_holdings: {
        Args: { _employee_id: string }
        Returns: {
          assigned_at: string
          category_name: string
          display_code: string
          display_name: string
          domain: string
          expiry_date: string
          expiry_label: string
          icon: string
          item_id: string
          status: string
        }[]
      }
      get_expiring_assets: {
        Args: { _company_id: string; _days_ahead?: number }
        Returns: {
          asset_code: string
          asset_id: string
          asset_name: string
          assignee_role: string
          category_id: string
          category_name: string
          category_prefix: string
          current_owner_id: string
          custom_fields: Json
          days_left: number
          domain: string
          expiry_date: string
          expiry_type: string
          field_key: string
          field_label: string
          is_assignable: boolean
          owner_name: string
          source_id: string
          source_type: string
        }[]
      }
      get_handover_form_by_token: {
        Args: { _token: string }
        Returns: {
          asset_id: string
          attached_document_url: string | null
          company_id: string
          created_at: string
          created_by: string | null
          delivery_method: string
          direction: string
          employee_id: string
          form_snapshot: Json
          free_text: string | null
          group_id: string | null
          id: string
          issuer_signature: string | null
          media: Json
          odometer_km: number | null
          pdf_url: string | null
          protocol_subtype: string | null
          protocol_type: string
          selected_fields: Json
          short_code: string | null
          sign_token: string
          signature_data: string | null
          signed_at: string | null
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "asset_handover_forms"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_live_employee_locations: {
        Args: { _company_id: string }
        Returns: {
          accuracy: number
          department: string
          direction: string
          employee_id: string
          full_name: string
          lat: number
          lng: number
          punch_at: string
          punch_id: string
          role: string
        }[]
      }
      get_offboarding_form_by_token: {
        Args: { _token: string }
        Returns: {
          attached_document_url: string | null
          company_id: string
          created_at: string
          created_by: string | null
          employee_id: string
          end_date: string | null
          form_index: number
          form_snapshot: Json
          id: string
          it_ticket_id: string | null
          pdf_url: string | null
          sign_token: string
          signature_data: string | null
          signed_at: string | null
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "offboarding_forms"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_permission_audit: {
        Args: { _company_id: string; _from: string; _to: string }
        Returns: {
          action: string
          actor_email: string
          actor_name: string
          company_id: string
          created_at: string
          details: string
          id: string
          target_email: string
          target_name: string
        }[]
      }
      get_permissions_snapshot: {
        Args: { _company_id: string }
        Returns: {
          banned: boolean
          company_role: string
          email: string
          full_name: string
          roles: string
          user_id: string
        }[]
      }
      get_punches_missing_address: {
        Args: { _punch_ids: string[] }
        Returns: {
          lat: number
          lng: number
          punch_id: string
        }[]
      }
      get_subordinate_employee_ids: {
        Args: { _manager_user_id: string }
        Returns: {
          employee_id: string
        }[]
      }
      get_tax_form_101_by_token: {
        Args: { _token: string }
        Returns: {
          access_token: string | null
          company_id: string
          created_at: string
          created_by: string | null
          employee_id: string
          form_data: Json
          id: string
          pdf_url: string | null
          sent_at: string | null
          sent_to: string[] | null
          signature_data: string | null
          signed_at: string | null
          status: string
          sub_employer_id: string | null
          tax_year: number
          token_expires_at: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "tax_form_101"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_tax_form_101_context_by_token: {
        Args: { _token: string }
        Returns: Json
      }
      git_decrypt_password: {
        Args: { _cipher: string; _key: string }
        Returns: string
      }
      git_encrypt_password: {
        Args: { _key: string; _plain: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      import_legacy_system_access: {
        Args: { _apply?: boolean; _company_id: string }
        Returns: Json
      }
      import_system_access_tree: {
        Args: { _paths: string[]; _system_id: string }
        Returns: Json
      }
      import_system_access_tree_core: {
        Args: {
          _actor: string
          _paths: string[]
          _source: string
          _system: Database["public"]["Tables"]["system_access_systems"]["Row"]
        }
        Returns: Json
      }
      ingest_system_access_tree: {
        Args: {
          _agent: string
          _paths: string[]
          _system_id: string
          _token: string
        }
        Returns: Json
      }
      is_company_admin: {
        Args: { _company_id: string; _user_id: string }
        Returns: boolean
      }
      is_direct_manager_of: {
        Args: { _employee_id: string; _user_id: string }
        Returns: boolean
      }
      is_hr: { Args: { _user_id: string }; Returns: boolean }
      is_legal: { Args: { _user_id: string }; Returns: boolean }
      is_my_employee_record: {
        Args: { _employee_id: string; _user_id: string }
        Returns: boolean
      }
      is_operations: { Args: { _user_id: string }; Returns: boolean }
      is_ops_staff: { Args: { _user_id: string }; Returns: boolean }
      is_payroll: { Args: { _user_id: string }; Returns: boolean }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      my_access_blocked: { Args: never; Returns: boolean }
      my_self_edit_count_this_month: { Args: never; Returns: number }
      onboarding_item_needs_asset: {
        Args: { _item_type: string }
        Returns: boolean
      }
      punch_sequence_broken: {
        Args: { _directions: string[] }
        Returns: boolean
      }
      request_system_access: {
        Args: {
          _employee_id: string
          _items: Json
          _note?: string
          _onboarding_process_id?: string
        }
        Returns: Json
      }
      request_system_access_revocation: {
        Args: { _employee_id: string; _grant_ids?: string[]; _note?: string }
        Returns: Json
      }
      resolve_handover_short_code: { Args: { _code: string }; Returns: string }
      resolve_system_access_grant: {
        Args: {
          _action: string
          _executed_at?: string
          _external_username?: string
          _grant_id: string
          _note?: string
        }
        Returns: {
          company_id: string
          created_at: string
          dispatch_ticket_id: string | null
          dispatched_at: string | null
          effective_from: string
          employee_id: string
          executed_at: string | null
          executed_by: string | null
          executed_by_name: string | null
          external_username: string | null
          group_id: string | null
          id: string
          note: string | null
          rejection_reason: string | null
          request_id: string
          resource_id: string | null
          revoke_dispatch_ticket_id: string | null
          revoke_dispatched_at: string | null
          revoke_due_at: string | null
          revoke_note: string | null
          revoke_request_id: string | null
          revoked_at: string | null
          revoked_by: string | null
          revoked_by_name: string | null
          status: string
          system_id: string
        }
        SetofOptions: {
          from: "*"
          to: "system_access_grants"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      revoke_system_access_scan_token: {
        Args: { _system_id: string }
        Returns: undefined
      }
      seed_default_permission_groups: {
        Args: { _company_id: string }
        Returns: undefined
      }
      set_attendance_day_leave: {
        Args: {
          _day: string
          _employee_id: string
          _type: Database["public"]["Enums"]["leave_request_type"]
        }
        Returns: undefined
      }
      set_company_attendance_auto_approve: {
        Args: { _company_id: string; _value: boolean }
        Returns: boolean
      }
      set_company_routing_emails: {
        Args: { _column: string; _company_id: string; _emails: string }
        Returns: undefined
      }
      set_employee_remote_punch: {
        Args: { _employee_id: string; _value: boolean }
        Returns: {
          access_revoked_at: string | null
          aliyah_date: string | null
          attendance_notifications_disabled: boolean
          balances_source: string | null
          balances_updated_at: string | null
          birth_date: string | null
          birthday_calendar_preference: Database["public"]["Enums"]["birthday_calendar_pref"]
          can_remote_punch: boolean
          city: string | null
          company_id: string | null
          contact_sort_order: number | null
          country_of_birth: string | null
          created_at: string
          department: string
          direct_manager_id: string | null
          email: string | null
          employee_code: string
          end_date: string | null
          end_date_recorded_at: string | null
          exclude_from_contacts: boolean
          full_name: string
          gender: string | null
          health_fund_member: boolean | null
          hebrew_birth_day: number | null
          hebrew_birth_month: number | null
          hebrew_birth_year: number | null
          house_number: string | null
          id: string
          id_number: string
          is_israeli_resident: boolean | null
          linked_user_id: string | null
          marital_status: string | null
          offboarding_snapshot: Json | null
          phone: string | null
          po_box: string | null
          postal_code: string | null
          role: string
          sick_balance: number
          start_date: string
          status: Database["public"]["Enums"]["employee_status"]
          street: string | null
          sub_employer_id: string | null
          tracks_attendance: boolean
          updated_at: string
          vacation_balance: number
          work_days: number[]
        }
        SetofOptions: {
          from: "*"
          to: "employees"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sign_handover_form_by_token: {
        Args: {
          _attached_url: string
          _form_snapshot: Json
          _pdf_url: string
          _signature: string
          _token: string
        }
        Returns: {
          asset_id: string
          attached_document_url: string | null
          company_id: string
          created_at: string
          created_by: string | null
          delivery_method: string
          direction: string
          employee_id: string
          form_snapshot: Json
          free_text: string | null
          group_id: string | null
          id: string
          issuer_signature: string | null
          media: Json
          odometer_km: number | null
          pdf_url: string | null
          protocol_subtype: string | null
          protocol_type: string
          selected_fields: Json
          short_code: string | null
          sign_token: string
          signature_data: string | null
          signed_at: string | null
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "asset_handover_forms"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sign_offboarding_form_by_token: {
        Args: {
          _attached_url: string
          _form_snapshot: Json
          _pdf_url: string
          _signature: string
          _token: string
        }
        Returns: {
          attached_document_url: string | null
          company_id: string
          created_at: string
          created_by: string | null
          employee_id: string
          end_date: string | null
          form_index: number
          form_snapshot: Json
          id: string
          it_ticket_id: string | null
          pdf_url: string | null
          sign_token: string
          signature_data: string | null
          signed_at: string | null
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "offboarding_forms"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      start_employee_offboarding: {
        Args: { _employee_id: string; _end_date: string }
        Returns: Json
      }
      submit_tax_form_101_by_token: {
        Args: {
          _form_data: Json
          _pdf_url: string
          _signature: string
          _token: string
        }
        Returns: {
          access_token: string | null
          company_id: string
          created_at: string
          created_by: string | null
          employee_id: string
          form_data: Json
          id: string
          pdf_url: string | null
          sent_at: string | null
          sent_to: string[] | null
          signature_data: string | null
          signed_at: string | null
          status: string
          sub_employer_id: string | null
          tax_year: number
          token_expires_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tax_form_101"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sync_system_access_tickets: {
        Args: { _request_id: string }
        Returns: undefined
      }
      sync_user_roles_from_groups: {
        Args: { _user_id: string }
        Returns: undefined
      }
      system_access_actor_name: { Args: { _uid: string }; Returns: string }
      system_access_can_manage: {
        Args: { _company_id: string }
        Returns: boolean
      }
      system_access_can_view: {
        Args: { _company_id: string }
        Returns: boolean
      }
      system_access_grant_label: {
        Args: {
          _grant: Database["public"]["Tables"]["system_access_grants"]["Row"]
        }
        Returns: string
      }
      system_access_grant_open: {
        Args: { _kind: string; _status: string }
        Returns: boolean
      }
      system_access_is_manager: {
        Args: { _company_id: string }
        Returns: boolean
      }
      system_access_is_owner: { Args: { _system_id: string }; Returns: boolean }
      system_access_request_grants: {
        Args: {
          _request: Database["public"]["Tables"]["system_access_requests"]["Row"]
        }
        Returns: {
          company_id: string
          created_at: string
          dispatch_ticket_id: string | null
          dispatched_at: string | null
          effective_from: string
          employee_id: string
          executed_at: string | null
          executed_by: string | null
          executed_by_name: string | null
          external_username: string | null
          group_id: string | null
          id: string
          note: string | null
          rejection_reason: string | null
          request_id: string
          resource_id: string | null
          revoke_dispatch_ticket_id: string | null
          revoke_dispatched_at: string | null
          revoke_due_at: string | null
          revoke_note: string | null
          revoke_request_id: string | null
          revoked_at: string | null
          revoked_by: string | null
          revoked_by_name: string | null
          status: string
          system_id: string
        }[]
        SetofOptions: {
          from: "system_access_requests"
          to: "system_access_grants"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      system_access_scan_status: { Args: { _system_id: string }; Returns: Json }
      system_access_status_label: { Args: { _status: string }; Returns: string }
      update_my_birthday_preference: {
        Args: {
          _hebrew_day?: number
          _hebrew_month?: number
          _hebrew_year?: number
          _preference: Database["public"]["Enums"]["birthday_calendar_pref"]
        }
        Returns: {
          access_revoked_at: string | null
          aliyah_date: string | null
          attendance_notifications_disabled: boolean
          balances_source: string | null
          balances_updated_at: string | null
          birth_date: string | null
          birthday_calendar_preference: Database["public"]["Enums"]["birthday_calendar_pref"]
          can_remote_punch: boolean
          city: string | null
          company_id: string | null
          contact_sort_order: number | null
          country_of_birth: string | null
          created_at: string
          department: string
          direct_manager_id: string | null
          email: string | null
          employee_code: string
          end_date: string | null
          end_date_recorded_at: string | null
          exclude_from_contacts: boolean
          full_name: string
          gender: string | null
          health_fund_member: boolean | null
          hebrew_birth_day: number | null
          hebrew_birth_month: number | null
          hebrew_birth_year: number | null
          house_number: string | null
          id: string
          id_number: string
          is_israeli_resident: boolean | null
          linked_user_id: string | null
          marital_status: string | null
          offboarding_snapshot: Json | null
          phone: string | null
          po_box: string | null
          postal_code: string | null
          role: string
          sick_balance: number
          start_date: string
          status: Database["public"]["Enums"]["employee_status"]
          street: string | null
          sub_employer_id: string | null
          tracks_attendance: boolean
          updated_at: string
          vacation_balance: number
          work_days: number[]
        }
        SetofOptions: {
          from: "*"
          to: "employees"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      user_company_ids: { Args: { _user_id: string }; Returns: string[] }
    }
    Enums: {
      access_status: "active" | "suspended" | "blocked"
      alert_severity: "critical" | "warning" | "info"
      app_role:
        | "admin"
        | "it_manager"
        | "employee"
        | "super_admin"
        | "direct_manager"
        | "payroll"
        | "operations"
        | "finance"
        | "legal"
        | "hr"
        | "secretariat"
        | "ceo"
      asset_status: "in_use" | "in_stock" | "in_repair" | "lost" | "inactive"
      birthday_calendar_pref: "gregorian" | "hebrew"
      employee_status: "active" | "onboarding" | "leaving" | "inactive"
      field_type: "text" | "number" | "date" | "list" | "list_multi"
      leave_request_status: "pending" | "approved" | "rejected" | "cancelled"
      leave_request_type:
        | "vacation"
        | "sick"
        | "personal"
        | "other"
        | "reserve"
        | "training"
        | "unpaid"
      permission_level: "read" | "write" | "admin"
      protocol_domain:
        | "physical"
        | "vehicle"
        | "digital"
        | "license"
        | "insurance"
        | "training"
        | "real_estate"
      system_role: "admin" | "it" | "employee"
      ticket_priority: "critical" | "high" | "medium" | "low"
      ticket_status: "open" | "in_progress" | "done"
      ticket_type:
        | "offboarding"
        | "access"
        | "software"
        | "hardware"
        | "onboarding"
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
      access_status: ["active", "suspended", "blocked"],
      alert_severity: ["critical", "warning", "info"],
      app_role: [
        "admin",
        "it_manager",
        "employee",
        "super_admin",
        "direct_manager",
        "payroll",
        "operations",
        "finance",
        "legal",
        "hr",
        "secretariat",
        "ceo",
      ],
      asset_status: ["in_use", "in_stock", "in_repair", "lost", "inactive"],
      birthday_calendar_pref: ["gregorian", "hebrew"],
      employee_status: ["active", "onboarding", "leaving", "inactive"],
      field_type: ["text", "number", "date", "list", "list_multi"],
      leave_request_status: ["pending", "approved", "rejected", "cancelled"],
      leave_request_type: [
        "vacation",
        "sick",
        "personal",
        "other",
        "reserve",
        "training",
        "unpaid",
      ],
      permission_level: ["read", "write", "admin"],
      protocol_domain: [
        "physical",
        "vehicle",
        "digital",
        "license",
        "insurance",
        "training",
        "real_estate",
      ],
      system_role: ["admin", "it", "employee"],
      ticket_priority: ["critical", "high", "medium", "low"],
      ticket_status: ["open", "in_progress", "done"],
      ticket_type: [
        "offboarding",
        "access",
        "software",
        "hardware",
        "onboarding",
      ],
    },
  },
} as const
