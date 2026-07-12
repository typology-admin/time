export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      lod_bands: {
        Row: {
          id: Database['public']['Enums']['lod_tier']
          slug: string
          label: string
          short_label: string
          description: string
          scale_order: number
          scale_group: string
          default_visible: boolean
          reveal_mode: Database['public']['Enums']['lod_reveal_mode']
          min_zoom: number | null
          max_zoom: number | null
          search_aliases: string[]
          wikidata_hints: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id: Database['public']['Enums']['lod_tier']
          slug: string
          label: string
          short_label: string
          description?: string
          scale_order: number
          scale_group?: string
          default_visible?: boolean
          reveal_mode?: Database['public']['Enums']['lod_reveal_mode']
          min_zoom?: number | null
          max_zoom?: number | null
          search_aliases?: string[]
          wikidata_hints?: Json
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['lod_bands']['Insert']>
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          email: string | null
          display_name: string | null
          role: Database['public']['Enums']['user_role']
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email?: string | null
          display_name?: string | null
          role?: Database['public']['Enums']['user_role']
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
        Relationships: []
      }
      segment_suggestions: {
        Row: {
          id: string
          submitted_by: string
          status: Database['public']['Enums']['suggestion_status']
          kind: Database['public']['Enums']['suggestion_kind']
          title: string
          payload: Json
          reviewer_id: string | null
          review_note: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          submitted_by: string
          status?: Database['public']['Enums']['suggestion_status']
          kind: Database['public']['Enums']['suggestion_kind']
          title: string
          payload?: Json
          reviewer_id?: string | null
          review_note?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['segment_suggestions']['Insert']>
        Relationships: []
      }
      timeline_nodes: {
        Row: {
          id: string
          mesh_source: Database['public']['Enums']['mesh_source']
          owner_id: string | null
          entity_type: string
          title: string
          time_start: number
          time_end: number
          lod_tier: Database['public']['Enums']['lod_tier']
          metadata: Json
          wikidata_id: string | null
          visibility: Database['public']['Enums']['segment_visibility']
          notability: number
          time_geom: unknown
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          mesh_source?: Database['public']['Enums']['mesh_source']
          owner_id?: string | null
          entity_type: string
          title: string
          time_start: number
          time_end: number
          lod_tier: Database['public']['Enums']['lod_tier']
          metadata?: Json
          wikidata_id?: string | null
          visibility?: Database['public']['Enums']['segment_visibility']
          notability?: number
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['timeline_nodes']['Insert']>
        Relationships: []
      }
      timeline_tracks: {
        Row: {
          id: string
          label: string
          description: string
          lod_tiers: Database['public']['Enums']['lod_tier'][]
          default_visible: boolean
          reveal_mode: Database['public']['Enums']['lod_reveal_mode']
          filter: Json
          search_aliases: string[]
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          label: string
          description?: string
          lod_tiers?: Database['public']['Enums']['lod_tier'][]
          default_visible?: boolean
          reveal_mode?: Database['public']['Enums']['lod_reveal_mode']
          filter?: Json
          search_aliases?: string[]
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['timeline_tracks']['Insert']>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      admin_update_lod_band: {
        Args: {
          p_band_id: Database['public']['Enums']['lod_tier']
          p_default_visible: boolean
          p_reveal_mode?: Database['public']['Enums']['lod_reveal_mode']
        }
        Returns: Database['public']['Tables']['lod_bands']['Row']
      }
      fetch_timeline_nodes_in_viewport: {
        Args: {
          p_time_min: number
          p_time_max: number
          p_lod_tiers: Database['public']['Enums']['lod_tier'][]
          p_mesh?: Database['public']['Enums']['mesh_source']
          p_owner_id?: string
          p_visibility_levels?: Database['public']['Enums']['segment_visibility'][]
          p_track_ids?: string[] | null
          p_limit?: number
        }
        Returns: Database['public']['Tables']['timeline_nodes']['Row'][]
      }
      fetch_visible_lod_bands: {
        Args: {
          p_include_hidden?: boolean
          p_query?: string | null
        }
        Returns: Database['public']['Tables']['lod_bands']['Row'][]
      }
      is_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
      search_timeline_nodes: {
        Args: {
          p_query: string
          p_time_min?: number
          p_time_max?: number
          p_lod_tiers?: Database['public']['Enums']['lod_tier'][] | null
          p_visibility_levels?: Database['public']['Enums']['segment_visibility'][]
          p_limit?: number
        }
        Returns: Database['public']['Tables']['timeline_nodes']['Row'][]
      }
    }
    Enums: {
      user_role: 'viewer' | 'editor' | 'admin'
      suggestion_status: 'pending' | 'approved' | 'rejected'
      suggestion_kind: 'segment' | 'detail' | 'edit'
      lod_reveal_mode: 'default' | 'zoom' | 'search' | 'manual'
      segment_visibility: 'featured' | 'standard' | 'extended' | 'search_only'
      lod_tier:
        | 'tier_0_cosmological'
        | 'tier_1_galactic'
        | 'tier_1_stellar'
        | 'tier_2_planetary'
        | 'tier_2_geologic'
        | 'tier_2_paleoclimate'
        | 'tier_3_evolution'
        | 'tier_3_era'
        | 'tier_4_cultural'
        | 'tier_4_technology'
        | 'tier_5_human'
        | 'tier_6_science'
        | 'tier_7_economy'
        | 'tier_8_environment'
        | 'tier_9_health'
        | 'tier_10_religion'
        | 'tier_11_linguistic'
        | 'tier_12_agricultural'
        | 'tier_13_misc'
        | 'tier_14_news'
        | 'tier_15_weather'
      mesh_source: 'global' | 'personal'
    }
    CompositeTypes: Record<string, never>
  }
}
