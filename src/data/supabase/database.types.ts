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
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['timeline_nodes']['Insert']>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      fetch_timeline_nodes_in_viewport: {
        Args: {
          p_time_min: number
          p_time_max: number
          p_lod_tiers: Database['public']['Enums']['lod_tier'][]
          p_mesh?: Database['public']['Enums']['mesh_source']
          p_owner_id?: string
        }
        Returns: Database['public']['Tables']['timeline_nodes']['Row'][]
      }
    }
    Enums: {
      user_role: 'viewer' | 'editor' | 'admin'
      suggestion_status: 'pending' | 'approved' | 'rejected'
      suggestion_kind: 'segment' | 'detail' | 'edit'
      lod_tier:
        | 'tier_1_galactic'
        | 'tier_2_geologic'
        | 'tier_3_era'
        | 'tier_4_cultural'
        | 'tier_6_science'
        | 'tier_5_human'
        | 'tier_7_economy'
      mesh_source: 'global' | 'personal'
    }
    CompositeTypes: Record<string, never>
  }
}
