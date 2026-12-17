// Hand-maintained to match supabase/migrations (same shape as `supabase gen types typescript`).

export type AppRole = 'manager' | 'employee';

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  __InternalSupabase: {
    PostgrestVersion: '12';
  };
  public: {
    Tables: {
      employees: {
        Row: {
          id: string;
          name: string;
          email: string;
          designation: string;
          department: string;
          joined_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          designation: string;
          department: string;
          joined_on?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['employees']['Insert']>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          title: string | null;
          role: AppRole;
          employee_id: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          title?: string | null;
          role: AppRole;
          employee_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'profiles_employee_id_fkey';
            columns: ['employee_id'];
            isOneToOne: true;
            referencedRelation: 'employees';
            referencedColumns: ['id'];
          },
        ];
      };
      reviews: {
        Row: {
          id: string;
          employee_id: string;
          review_month: string;
          output_quality: number;
          attendance: number;
          teamwork: number;
          overall_score: number;
          manager_comment: string;
          reviewed_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          review_month: string;
          output_quality: number;
          attendance: number;
          teamwork: number;
          manager_comment: string;
          reviewed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['reviews']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'reviews_employee_id_fkey';
            columns: ['employee_id'];
            isOneToOne: false;
            referencedRelation: 'employees';
            referencedColumns: ['id'];
          },
        ];
      };
      ai_insights: {
        Row: {
          employee_id: string;
          data_signature: string;
          review_count: number;
          insight: Json;
          model: string;
          generated_at: string;
        };
        Insert: {
          employee_id: string;
          data_signature: string;
          review_count: number;
          insight: Json;
          model: string;
          generated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['ai_insights']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'ai_insights_employee_id_fkey';
            columns: ['employee_id'];
            isOneToOne: true;
            referencedRelation: 'employees';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<never, never>;
    Functions: {
      is_manager: { Args: Record<PropertyKey, never>; Returns: boolean };
      current_employee_id: { Args: Record<PropertyKey, never>; Returns: string | null };
    };
    Enums: {
      app_role: AppRole;
    };
    CompositeTypes: Record<never, never>;
  };
}

export type EmployeeRow = Database['public']['Tables']['employees']['Row'];
export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type ReviewRow = Database['public']['Tables']['reviews']['Row'];
export type ReviewInsert = Database['public']['Tables']['reviews']['Insert'];
export type AiInsightRow = Database['public']['Tables']['ai_insights']['Row'];
