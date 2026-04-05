// lib/supabase/types.ts
export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type LicenseType = 'personal' | 'commercial' | 'paid_ads'
export type VideoStatus = 'pending' | 'approved' | 'rejected' | 'live'
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded'
export type EscrowStatus = 'held' | 'released' | 'refunded'
export type EarningStatus = 'pending' | 'available' | 'withdrawn'
export type UserRole = 'buyer' | 'creator' | 'admin'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string | null
          display_name: string | null
          bio: string | null
          avatar_url: string | null
          role: UserRole
          niche_prefs: string[]
          instagram_url: string | null
          is_verified: boolean
          follower_count: number
          total_sales: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'follower_count' | 'total_sales' | 'is_verified' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      videos: {
        Row: {
          id: string
          creator_id: string
          title: string
          description: string | null
          product_name: string
          brand_name: string | null
          niche: string
          content_type: string | null
          video_key: string | null
          raw_video_key: string | null
          thumbnail_key: string | null
          duration_seconds: number | null
          resolution: string
          price_personal: number
          price_commercial: number
          price_paid_ads: number
          status: VideoStatus
          rejection_reason: string | null
          view_count: number
          save_count: number
          sale_count: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['videos']['Row'], 'id' | 'view_count' | 'save_count' | 'sale_count' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['videos']['Insert']>
      }
      purchases: {
        Row: {
          id: string
          buyer_id: string
          video_id: string
          creator_id: string
          license_type: LicenseType
          amount_paise: number
          platform_fee_paise: number
          creator_payout_paise: number
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          payment_status: PaymentStatus
          escrow_status: EscrowStatus
          escrow_release_at: string | null
          download_count: number
          max_downloads: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['purchases']['Row'], 'id' | 'download_count' | 'created_at'>
        Update: Partial<Database['public']['Tables']['purchases']['Insert']>
      }
      earnings: {
        Row: {
          id: string
          creator_id: string
          purchase_id: string
          amount_paise: number
          status: EarningStatus
          available_at: string | null
          withdrawn_at: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['earnings']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['earnings']['Insert']>
      }
      saves: {
        Row: { user_id: string; video_id: string; created_at: string }
        Insert: { user_id: string; video_id: string }
        Update: never
      }
      disputes: {
        Row: {
          id: string; purchase_id: string; raised_by: string
          issue_type: string; description: string; screenshot_key: string | null
          status: string; resolution: string | null; created_at: string; resolved_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['disputes']['Row'], 'id' | 'status' | 'resolution' | 'created_at' | 'resolved_at'>
        Update: Partial<Database['public']['Tables']['disputes']['Insert']>
      }
      notifications: {
        Row: {
          id: string; user_id: string; type: string; title: string
          body: string; data: Json; is_read: boolean; created_at: string
        }
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'is_read' | 'created_at'>
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>
      }
      niches: {
        Row: { slug: string; label: string; emoji: string; color: string }
        Insert: Database['public']['Tables']['niches']['Row']
        Update: Partial<Database['public']['Tables']['niches']['Row']>
      }
    }
    Functions: {
      search_videos: {
        Args: { query: string; niche_filter?: string }
        Returns: Database['public']['Tables']['videos']['Row'][]
      }
      get_creator_earnings_summary: {
        Args: { p_creator_id: string }
        Returns: Json
      }
    }
  }
}

// Convenience types
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Video = Database['public']['Tables']['videos']['Row']
export type Purchase = Database['public']['Tables']['purchases']['Row']
export type Earning = Database['public']['Tables']['earnings']['Row']
export type Notification = Database['public']['Tables']['notifications']['Row']

// Video with creator profile joined
export type VideoWithCreator = Video & { profiles: Pick<Profile, 'id' | 'display_name' | 'avatar_url' | 'is_verified' | 'follower_count'> }

// Helpers
export const paiseToRupees = (paise: number) => paise / 100
export const rupeesToPaise = (rupees: number) => Math.round(rupees * 100)
export const formatRupees = (paise: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100)
