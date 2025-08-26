export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      prs: {
        Row: {
          id: string
          user_id: string
          repo: string
          title: string
          description: string | null
          url: string
          number: number
          state: string
          merged_at: string | null
          created_at: string
          updated_at: string
          repo_full_name?: string | null
          repo_owner?: string | null
          repo_name?: string | null
          repo_description?: string | null
          repo_language?: string | null
          repo_stars?: number | null
          repo_forks?: number | null
          pr_additions?: number | null
          pr_deletions?: number | null
          pr_changed_files?: number | null
          pr_labels?: string[] | null
          pr_assignees?: string[] | null
          pr_reviewers?: string[] | null
          pr_commits?: number | null
          pr_comments?: number | null
          is_draft?: boolean | null
          github_pr_id?: number | null
          pr_closed_at?: string | null
        }
        Insert: {
          id?: string
          user_id: string
          repo: string
          title: string
          description?: string | null
          url: string
          number: number
          state: string
          merged_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          repo?: string
          title?: string
          description?: string | null
          url?: string
          number?: number
          state?: string
          merged_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      reports: {
        Row: {
          id: string
          user_id: string
          report_text: string
          title: string | null
          pr_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          report_text: string
          title?: string | null
          pr_count: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          report_text?: string
          title?: string | null
          pr_count?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}