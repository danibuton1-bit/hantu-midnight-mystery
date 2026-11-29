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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      account_locks: {
        Row: {
          pass_hash: string
          profile_id: string
          updated_at: string
        }
        Insert: {
          pass_hash: string
          profile_id: string
          updated_at?: string
        }
        Update: {
          pass_hash?: string
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_locks_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_profiles: {
        Row: {
          created_at: string
          profile_id: string
        }
        Insert: {
          created_at?: string
          profile_id: string
        }
        Update: {
          created_at?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_profiles_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          recipient_id: string | null
          sender_id: string
          sender_karakter: string
          sender_nama: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          recipient_id?: string | null
          sender_id: string
          sender_karakter: string
          sender_nama: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          recipient_id?: string | null
          sender_id?: string
          sender_karakter?: string
          sender_nama?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
        }
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_addressee_id_fkey"
            columns: ["addressee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_state: {
        Row: {
          keys_found: number
          room_code: string
          started_at: string | null
          updated_at: string
          winner: string | null
        }
        Insert: {
          keys_found?: number
          room_code: string
          started_at?: string | null
          updated_at?: string
          winner?: string | null
        }
        Update: {
          keys_found?: number
          room_code?: string
          started_at?: string | null
          updated_at?: string
          winner?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_state_room_code_fkey"
            columns: ["room_code"]
            isOneToOne: true
            referencedRelation: "rooms"
            referencedColumns: ["code"]
          },
        ]
      }
      mail_reward_claims: {
        Row: {
          announcement_id: string
          claimed_at: string
          profile_id: string
        }
        Insert: {
          announcement_id: string
          claimed_at?: string
          profile_id: string
        }
        Update: {
          announcement_id?: string
          claimed_at?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mail_reward_claims_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "system_announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mail_reward_claims_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          created_at: string
          ghost: string | null
          id: string
          kind: string
          media_type: string
          nama: string
          path: string
          url: string
        }
        Insert: {
          created_at?: string
          ghost?: string | null
          id?: string
          kind: string
          media_type?: string
          nama?: string
          path: string
          url: string
        }
        Update: {
          created_at?: string
          ghost?: string | null
          id?: string
          kind?: string
          media_type?: string
          nama?: string
          path?: string
          url?: string
        }
        Relationships: []
      }
      players: {
        Row: {
          id: string
          joined_at: string
          karakter: string
          nama: string
          profile_id: string
          role: string | null
          role_pref: string
          room_code: string
          status: string
          username: string
        }
        Insert: {
          id?: string
          joined_at?: string
          karakter: string
          nama: string
          profile_id: string
          role?: string | null
          role_pref?: string
          room_code: string
          status?: string
          username: string
        }
        Update: {
          id?: string
          joined_at?: string
          karakter?: string
          nama?: string
          profile_id?: string
          role?: string | null
          role_pref?: string
          room_code?: string
          status?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "players_room_code_fkey"
            columns: ["room_code"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["code"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar: string | null
          bingkai: string | null
          created_at: string
          diamond: number
          id: string
          karakter_pilihan: string
          kode_id: string
          koin: number
          koleksi: string[]
          last_award_at: string | null
          matches: number
          nama: string
          royale_tokens: Json
          rp: number
          tanggal_lahir: string
          total_topup: number
          username: string
          wins: number
          xp: number
        }
        Insert: {
          avatar?: string | null
          bingkai?: string | null
          created_at?: string
          diamond?: number
          id?: string
          karakter_pilihan?: string
          kode_id: string
          koin?: number
          koleksi?: string[]
          last_award_at?: string | null
          matches?: number
          nama: string
          royale_tokens?: Json
          rp?: number
          tanggal_lahir: string
          total_topup?: number
          username: string
          wins?: number
          xp?: number
        }
        Update: {
          avatar?: string | null
          bingkai?: string | null
          created_at?: string
          diamond?: number
          id?: string
          karakter_pilihan?: string
          kode_id?: string
          koin?: number
          koleksi?: string[]
          last_award_at?: string | null
          matches?: number
          nama?: string
          royale_tokens?: Json
          rp?: number
          tanggal_lahir?: string
          total_topup?: number
          username?: string
          wins?: number
          xp?: number
        }
        Relationships: []
      }
      rooms: {
        Row: {
          bots: boolean
          code: string
          countdown_until: string | null
          created_at: string
          host_id: string
          map: string
          status: string
          team_mode: string
        }
        Insert: {
          bots?: boolean
          code: string
          countdown_until?: string | null
          created_at?: string
          host_id: string
          map?: string
          status?: string
          team_mode?: string
        }
        Update: {
          bots?: boolean
          code?: string
          countdown_until?: string | null
          created_at?: string
          host_id?: string
          map?: string
          status?: string
          team_mode?: string
        }
        Relationships: []
      }
      system_announcements: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          recipient_id: string | null
          reward_character: string | null
          sender_nama: string
          title: string
        }
        Insert: {
          body: string
          category?: string
          created_at?: string
          id?: string
          recipient_id?: string | null
          reward_character?: string | null
          sender_nama?: string
          title: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          recipient_id?: string | null
          reward_character?: string | null
          sender_nama?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_announcements_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      topup_requests: {
        Row: {
          amount: number
          created_at: string
          decided_at: string | null
          id: string
          proof: string
          requester_id: string
          status: string
          target_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          decided_at?: string | null
          id?: string
          proof: string
          requester_id: string
          status?: string
          target_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          decided_at?: string | null
          id?: string
          proof?: string
          requester_id?: string
          status?: string
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topup_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topup_requests_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_decide_topup: {
        Args: {
          p_approve: boolean
          p_id: string
          p_kode: string
          p_request: string
        }
        Returns: undefined
      }
      admin_list_topups: {
        Args: { p_id: string; p_kode: string }
        Returns: {
          amount: number
          created_at: string
          id: string
          proof: string
          requester_kode: string
          requester_nama: string
          status: string
          target_kode: string
          target_nama: string
        }[]
      }
      award_match: {
        Args: { p_id: string; p_kode: string; p_won: boolean }
        Returns: Json
      }
      claim_mail_reward: {
        Args: { p_announcement: string; p_id: string; p_kode: string }
        Returns: Json
      }
      create_profile: {
        Args: { p_karakter: string; p_nama: string; p_tanggal: string }
        Returns: {
          avatar: string | null
          bingkai: string | null
          created_at: string
          diamond: number
          id: string
          karakter_pilihan: string
          kode_id: string
          koin: number
          koleksi: string[]
          last_award_at: string | null
          matches: number
          nama: string
          royale_tokens: Json
          rp: number
          tanggal_lahir: string
          total_topup: number
          username: string
          wins: number
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_squad_room: {
        Args: { p_code: string; p_id: string; p_kode: string }
        Returns: boolean
      }
      delete_announcement: {
        Args: { p_announcement_id: string; p_id: string; p_kode: string }
        Returns: undefined
      }
      finish_room_match: {
        Args: {
          p_code: string
          p_id: string
          p_keys_found: number
          p_kode: string
          p_winner: string
        }
        Returns: undefined
      }
      get_my_royale: { Args: { p_id: string; p_kode: string }; Returns: Json }
      get_my_stats: { Args: { p_id: string; p_kode: string }; Returns: Json }
      has_password: { Args: { p_id: string; p_kode: string }; Returns: boolean }
      is_admin: { Args: { p_id: string; p_kode: string }; Returns: boolean }
      join_squad_room: {
        Args: { p_code: string; p_id: string; p_kode: string }
        Returns: string
      }
      kick_offline_player: {
        Args: {
          p_code: string
          p_id: string
          p_kode: string
          p_target_id: string
        }
        Returns: undefined
      }
      leave_squad_room: {
        Args: { p_code: string; p_id: string; p_kode: string }
        Returns: undefined
      }
      list_dm: {
        Args: { p_id: string; p_kode: string; p_other: string }
        Returns: {
          body: string
          created_at: string
          id: string
          recipient_id: string | null
          sender_id: string
          sender_karakter: string
          sender_nama: string
        }[]
        SetofOptions: {
          from: "*"
          to: "chat_messages"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      list_friends: {
        Args: { p_id: string; p_kode: string }
        Returns: {
          friend_id: string
          incoming: boolean
          karakter: string
          kode_id: string
          nama: string
          status: string
          username: string
        }[]
      }
      login_id_card: {
        Args: { p_kode: string; p_nama: string }
        Returns: {
          avatar: string | null
          bingkai: string | null
          created_at: string
          diamond: number
          id: string
          karakter_pilihan: string
          kode_id: string
          koin: number
          koleksi: string[]
          last_award_at: string | null
          matches: number
          nama: string
          royale_tokens: Json
          rp: number
          tanggal_lahir: string
          total_topup: number
          username: string
          wins: number
          xp: number
        }[]
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      login_secure: {
        Args: { p_kode: string; p_nama: string; p_pass: string }
        Returns: Json
      }
      me_ok: { Args: { p_id: string; p_kode: string }; Returns: boolean }
      my_mail: {
        Args: { p_id: string; p_kode: string }
        Returns: {
          body: string
          category: string
          created_at: string
          id: string
          recipient_id: string | null
          reward_character: string | null
          sender_nama: string
          title: string
        }[]
        SetofOptions: {
          from: "*"
          to: "system_announcements"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      my_mail_claims: {
        Args: { p_id: string; p_kode: string }
        Returns: {
          announcement_id: string
        }[]
      }
      my_topups: {
        Args: { p_id: string; p_kode: string }
        Returns: {
          amount: number
          created_at: string
          id: string
          status: string
          target_kode: string
          target_nama: string
        }[]
      }
      prime_level: { Args: { p_total: number }; Returns: number }
      prime_of: {
        Args: { p_ids: string[] }
        Returns: {
          id: string
          prime: number
        }[]
      }
      publish_announcement: {
        Args: {
          p_body: string
          p_category?: string
          p_id: string
          p_kode: string
          p_title: string
        }
        Returns: {
          body: string
          category: string
          created_at: string
          id: string
          recipient_id: string | null
          reward_character: string | null
          sender_nama: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "system_announcements"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      redeem_royale: {
        Args: {
          p_banner: string
          p_id: string
          p_kode: string
          p_reward: string
        }
        Returns: Json
      }
      request_topup: {
        Args: {
          p_amount: number
          p_id: string
          p_kode: string
          p_proof: string
          p_target_kode: string
        }
        Returns: string
      }
      reset_room_to_lobby: {
        Args: { p_code: string; p_id: string; p_kode: string }
        Returns: undefined
      }
      respond_friend: {
        Args: {
          p_accept: boolean
          p_id: string
          p_kode: string
          p_other: string
        }
        Returns: undefined
      }
      send_chat: {
        Args: { p_body: string; p_id: string; p_kode: string; p_to: string }
        Returns: undefined
      }
      send_friend_request: {
        Args: { p_id: string; p_kode: string; p_target_kode: string }
        Returns: string
      }
      set_avatar: {
        Args: { p_data: string; p_id: string; p_kode: string }
        Returns: boolean
      }
      set_bingkai: {
        Args: { p_bingkai: string; p_id: string; p_kode: string }
        Returns: boolean
      }
      set_karakter: {
        Args: { p_id: string; p_karakter: string; p_kode: string }
        Returns: {
          avatar: string | null
          bingkai: string | null
          created_at: string
          diamond: number
          id: string
          karakter_pilihan: string
          kode_id: string
          koin: number
          koleksi: string[]
          last_award_at: string | null
          matches: number
          nama: string
          royale_tokens: Json
          rp: number
          tanggal_lahir: string
          total_topup: number
          username: string
          wins: number
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_password: {
        Args: { p_id: string; p_kode: string; p_new: string; p_old: string }
        Returns: undefined
      }
      set_player_pref: {
        Args: { p_code: string; p_id: string; p_kode: string; p_pref: string }
        Returns: undefined
      }
      spin_pusaka: { Args: { p_id: string; p_kode: string }; Returns: Json }
      spin_royale: {
        Args: {
          p_banner: string
          p_count: number
          p_id: string
          p_kode: string
        }
        Returns: Json
      }
      start_room_match: {
        Args: {
          p_code: string
          p_id: string
          p_kode: string
          p_roles: Json
          p_started_at: string
        }
        Returns: undefined
      }
      update_player_status: {
        Args: { p_code: string; p_id: string; p_kode: string; p_status: string }
        Returns: undefined
      }
      update_room_countdown: {
        Args: { p_code: string; p_id: string; p_kode: string; p_until: string }
        Returns: undefined
      }
      update_room_mode: {
        Args: {
          p_bots: boolean
          p_code: string
          p_id: string
          p_kode: string
          p_map: string
          p_team_mode: string
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
