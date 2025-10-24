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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      analytics_events: {
        Row: {
          browser: string | null
          chatbot_id: string
          city: string | null
          country: string | null
          created_at: string | null
          device_type: string | null
          duration_ms: number | null
          event_type: string
          geolocation: Json | null
          id: string
          metadata: Json | null
          os: string | null
          page_url: string | null
          session_id: string
          user_agent: string | null
        }
        Insert: {
          browser?: string | null
          chatbot_id: string
          city?: string | null
          country?: string | null
          created_at?: string | null
          device_type?: string | null
          duration_ms?: number | null
          event_type: string
          geolocation?: Json | null
          id?: string
          metadata?: Json | null
          os?: string | null
          page_url?: string | null
          session_id: string
          user_agent?: string | null
        }
        Update: {
          browser?: string | null
          chatbot_id?: string
          city?: string | null
          country?: string | null
          created_at?: string | null
          device_type?: string | null
          duration_ms?: number | null
          event_type?: string
          geolocation?: Json | null
          id?: string
          metadata?: Json | null
          os?: string | null
          page_url?: string | null
          session_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_chatbot_id_fkey"
            columns: ["chatbot_id"]
            isOneToOne: false
            referencedRelation: "chatbots"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_summary: {
        Row: {
          avg_messages_per_conversation: number | null
          avg_response_time_ms: number | null
          avg_session_duration_ms: number | null
          chatbot_id: string
          created_at: string | null
          engagement_rate: number | null
          id: string
          period_end: string
          period_start: string
          satisfaction_score: number | null
          top_questions: Json | null
          total_chat_opens: number | null
          total_conversations: number | null
          total_messages: number | null
          total_widget_loads: number | null
        }
        Insert: {
          avg_messages_per_conversation?: number | null
          avg_response_time_ms?: number | null
          avg_session_duration_ms?: number | null
          chatbot_id: string
          created_at?: string | null
          engagement_rate?: number | null
          id?: string
          period_end: string
          period_start: string
          satisfaction_score?: number | null
          top_questions?: Json | null
          total_chat_opens?: number | null
          total_conversations?: number | null
          total_messages?: number | null
          total_widget_loads?: number | null
        }
        Update: {
          avg_messages_per_conversation?: number | null
          avg_response_time_ms?: number | null
          avg_session_duration_ms?: number | null
          chatbot_id?: string
          created_at?: string | null
          engagement_rate?: number | null
          id?: string
          period_end?: string
          period_start?: string
          satisfaction_score?: number | null
          top_questions?: Json | null
          total_chat_opens?: number | null
          total_conversations?: number | null
          total_messages?: number | null
          total_widget_loads?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_summary_chatbot_id_fkey"
            columns: ["chatbot_id"]
            isOneToOne: false
            referencedRelation: "chatbots"
            referencedColumns: ["id"]
          },
        ]
      }
      chatbot_settings: {
        Row: {
          avatar_url: string | null
          bot_name_display: string | null
          chatbot_id: string
          created_at: string | null
          id: string
          placeholder_text: string | null
          position: string | null
          show_branding: boolean | null
          theme_color: string | null
          updated_at: string | null
          welcome_message: string | null
        }
        Insert: {
          avatar_url?: string | null
          bot_name_display?: string | null
          chatbot_id: string
          created_at?: string | null
          id?: string
          placeholder_text?: string | null
          position?: string | null
          show_branding?: boolean | null
          theme_color?: string | null
          updated_at?: string | null
          welcome_message?: string | null
        }
        Update: {
          avatar_url?: string | null
          bot_name_display?: string | null
          chatbot_id?: string
          created_at?: string | null
          id?: string
          placeholder_text?: string | null
          position?: string | null
          show_branding?: boolean | null
          theme_color?: string | null
          updated_at?: string | null
          welcome_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chatbot_settings_chatbot_id_fkey"
            columns: ["chatbot_id"]
            isOneToOne: true
            referencedRelation: "chatbots"
            referencedColumns: ["id"]
          },
        ]
      }
      chatbots: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          last_trained_at: string | null
          model: string
          name: string
          status: string
          system_prompt: string
          updated_at: string | null
          user_id: string
          website_url: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          last_trained_at?: string | null
          model?: string
          name: string
          status?: string
          system_prompt?: string
          updated_at?: string | null
          user_id: string
          website_url?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          last_trained_at?: string | null
          model?: string
          name?: string
          status?: string
          system_prompt?: string
          updated_at?: string | null
          user_id?: string
          website_url?: string | null
        }
        Relationships: []
      }
      conversation_feedback: {
        Row: {
          conversation_id: string | null
          created_at: string | null
          feedback_text: string | null
          id: string
          rating: number | null
        }
        Insert: {
          conversation_id?: string | null
          created_at?: string | null
          feedback_text?: string | null
          id?: string
          rating?: number | null
        }
        Update: {
          conversation_id?: string | null
          created_at?: string | null
          feedback_text?: string | null
          id?: string
          rating?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "conversation_feedback_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          chatbot_id: string
          created_at: string | null
          id: string
          metadata: Json | null
          session_id: string | null
          updated_at: string | null
          user_email: string | null
          user_name: string | null
        }
        Insert: {
          chatbot_id: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          session_id?: string | null
          updated_at?: string | null
          user_email?: string | null
          user_name?: string | null
        }
        Update: {
          chatbot_id?: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          session_id?: string | null
          updated_at?: string | null
          user_email?: string | null
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_chatbot_id_fkey"
            columns: ["chatbot_id"]
            isOneToOne: false
            referencedRelation: "chatbots"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_sources: {
        Row: {
          chatbot_id: string
          content: string | null
          crawl_frequency: string | null
          crawl_stats: Json | null
          created_at: string | null
          file_name: string | null
          file_path: string | null
          id: string
          last_crawled_at: string | null
          metadata: Json | null
          next_crawl_at: string | null
          source_type: string
          source_url: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          chatbot_id: string
          content?: string | null
          crawl_frequency?: string | null
          crawl_stats?: Json | null
          created_at?: string | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          last_crawled_at?: string | null
          metadata?: Json | null
          next_crawl_at?: string | null
          source_type: string
          source_url?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          chatbot_id?: string
          content?: string | null
          crawl_frequency?: string | null
          crawl_stats?: Json | null
          created_at?: string | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          last_crawled_at?: string | null
          metadata?: Json | null
          next_crawl_at?: string | null
          source_type?: string
          source_url?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_sources_chatbot_id_fkey"
            columns: ["chatbot_id"]
            isOneToOne: false
            referencedRelation: "chatbots"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string | null
          id: string
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string | null
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string | null
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string
          full_name: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email: string
          full_name?: string | null
          id: string
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_next_crawl_time: {
        Args: { base_time?: string; frequency: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
