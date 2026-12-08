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
      account_opening_requests: {
        Row: {
          bank_code: string
          client_key: string | null
          consent_accepted_at: string | null
          consent_text: string | null
          consent_version: string | null
          created_at: string
          currencies: string[]
          custody_acknowledged: boolean
          external_reference: string | null
          id: string
          integration_status: string
          privacy_accepted: boolean
          request_reference: string
          request_terms_accepted: boolean
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bank_code: string
          client_key?: string | null
          consent_accepted_at?: string | null
          consent_text?: string | null
          consent_version?: string | null
          created_at?: string
          currencies: string[]
          custody_acknowledged?: boolean
          external_reference?: string | null
          id?: string
          integration_status?: string
          privacy_accepted?: boolean
          request_reference?: string
          request_terms_accepted?: boolean
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          bank_code?: string
          client_key?: string | null
          consent_accepted_at?: string | null
          consent_text?: string | null
          consent_version?: string | null
          created_at?: string
          currencies?: string[]
          custody_acknowledged?: boolean
          external_reference?: string | null
          id?: string
          integration_status?: string
          privacy_accepted?: boolean
          request_reference?: string
          request_terms_accepted?: boolean
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_opening_requests_bank_code_fkey"
            columns: ["bank_code"]
            isOneToOne: false
            referencedRelation: "partner_banks"
            referencedColumns: ["code"]
          },
        ]
      }
      account_security: {
        Row: {
          account_id: string
          pin_hash: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          pin_hash: string
        }
        Update: {
          account_id?: string
          pin_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_security_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          available_balance: number
          balance: number
          bank_account_number: string | null
          created_at: string
          currency: string
          has_dedicated_pin: boolean
          id: string
          kind: string
          locked_until: string | null
          name: string
          parent_account_id: string | null
          pending_incoming: number
          pending_outgoing: number
          reserved_balance: number
          status: string
          target: number | null
          user_id: string
          visual_key: string | null
        }
        ComputedFields: never
        Insert: {
          available_balance?: number
          balance?: number
          bank_account_number?: string | null
          created_at?: string
          currency?: string
          has_dedicated_pin?: boolean
          id?: string
          kind?: string
          locked_until?: string | null
          name: string
          parent_account_id?: string | null
          pending_incoming?: number
          pending_outgoing?: number
          reserved_balance?: number
          status?: string
          target?: number | null
          user_id: string
          visual_key?: string | null
        }
        Update: {
          available_balance?: number
          balance?: number
          bank_account_number?: string | null
          created_at?: string
          currency?: string
          has_dedicated_pin?: boolean
          id?: string
          kind?: string
          locked_until?: string | null
          name?: string
          parent_account_id?: string | null
          pending_incoming?: number
          pending_outgoing?: number
          reserved_balance?: number
          status?: string
          target?: number | null
          user_id?: string
          visual_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accounts_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          target: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target?: string | null
        }
        Relationships: []
      }
      disputes: {
        Row: {
          created_at: string
          id: string
          reason: string
          resolution: string | null
          resolved_at: string | null
          status: string
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          resolution?: string | null
          resolved_at?: string | null
          status?: string
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          resolution?: string | null
          resolved_at?: string | null
          status?: string
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "disputes_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          currency: string
          description: string | null
          doc_type: string
          expense_date: string | null
          file_name: string | null
          file_path: string | null
          id: string
          user_id: string
          vendor: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category?: string
          created_at?: string
          currency?: string
          description?: string | null
          doc_type?: string
          expense_date?: string | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          user_id?: string
          vendor?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          currency?: string
          description?: string | null
          doc_type?: string
          expense_date?: string | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          user_id?: string
          vendor?: string
        }
        Relationships: []
      }
      fee_rules: {
        Row: {
          active: boolean
          created_at: string
          currency: string | null
          fixed: number
          id: string
          method: string | null
          min_fee: number
          operation: string
          partner: string | null
          percent: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          currency?: string | null
          fixed?: number
          id?: string
          method?: string | null
          min_fee?: number
          operation: string
          partner?: string | null
          percent?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          currency?: string | null
          fixed?: number
          id?: string
          method?: string | null
          min_fee?: number
          operation?: string
          partner?: string | null
          percent?: number
        }
        Relationships: []
      }
      goals: {
        Row: {
          account_id: string
          created_at: string
          currency: string
          deadline: string | null
          icon: string
          id: string
          name: string
          saved: number
          target: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          currency?: string
          deadline?: string | null
          icon?: string
          id?: string
          name: string
          saved?: number
          target: number
          user_id: string
        }
        Update: {
          account_id?: string
          created_at?: string
          currency?: string
          deadline?: string | null
          icon?: string
          id?: string
          name?: string
          saved?: number
          target?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      group_contributions: {
        Row: {
          amount: number
          contributor_name: string | null
          created_at: string
          group_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          contributor_name?: string | null
          created_at?: string
          group_id: string
          id?: string
          user_id: string
        }
        Update: {
          amount?: number
          contributor_name?: string | null
          created_at?: string
          group_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_contributions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_withdrawals: {
        Row: {
          account_id: string
          amount: number
          created_at: string
          decided_at: string | null
          group_id: string
          id: string
          reason: string | null
          requested_by: string
          status: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          created_at?: string
          decided_at?: string | null
          group_id: string
          id?: string
          reason?: string | null
          requested_by: string
          status?: string
        }
        Update: {
          account_id?: string
          amount?: number
          created_at?: string
          decided_at?: string | null
          group_id?: string
          id?: string
          reason?: string | null
          requested_by?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_withdrawals_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_withdrawals_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          category: string
          collected: number
          created_at: string
          currency: string
          deadline: string | null
          id: string
          name: string
          owner_id: string
          target: number | null
          visual_key: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          collected?: number
          created_at?: string
          currency?: string
          deadline?: string | null
          id?: string
          name: string
          owner_id: string
          target?: number | null
          visual_key?: string | null
        }
        Update: {
          category?: string
          collected?: number
          created_at?: string
          currency?: string
          deadline?: string | null
          id?: string
          name?: string
          owner_id?: string
          target?: number | null
          visual_key?: string | null
        }
        Relationships: []
      }
      incidents: {
        Row: {
          created_at: string
          created_by: string | null
          details: string | null
          id: string
          resolved_at: string | null
          severity: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          details?: string | null
          id?: string
          resolved_at?: string | null
          severity?: string
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          details?: string | null
          id?: string
          resolved_at?: string | null
          severity?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      ledger_entries: {
        Row: {
          account_id: string | null
          created_at: string
          credit: number
          currency: string
          debit: number
          id: number
          journal_id: string
          ledger_account: string
          line_no: number
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          created_at?: string
          credit?: number
          currency: string
          debit?: number
          id?: never
          journal_id: string
          ledger_account: string
          line_no: number
        }
        Update: {
          account_id?: string | null
          created_at?: string
          credit?: number
          currency?: string
          debit?: number
          id?: never
          journal_id?: string
          ledger_account?: string
          line_no?: number
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_journal_id_fkey"
            columns: ["journal_id"]
            isOneToOne: false
            referencedRelation: "ledger_journals"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_journals: {
        Row: {
          created_at: string
          hash: string
          id: string
          operation: string
          payload: NonNullable<Json>
          previous_hash: string | null
          sequence: number
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hash: string
          id?: string
          operation: string
          payload: NonNullable<Json>
          previous_hash?: string | null
          sequence?: never
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          hash?: string
          id?: string
          operation?: string
          payload?: NonNullable<Json>
          previous_hash?: string | null
          sequence?: never
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ledger_journals_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          read: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      operation_requests: {
        Row: {
          completed_at: string | null
          created_at: string
          fingerprint: string
          idempotency_key: string
          operation: string
          result: Json | null
          state: string
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          fingerprint: string
          idempotency_key: string
          operation: string
          result?: Json | null
          state?: string
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          fingerprint?: string
          idempotency_key?: string
          operation?: string
          result?: Json | null
          state?: string
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "operation_requests_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_banks: {
        Row: {
          api_opening: boolean
          code: string
          created_at: string
          name: string
          sort_order: number
          status: string
        }
        ComputedFields: never
        Insert: {
          api_opening?: boolean
          code: string
          created_at?: string
          name: string
          sort_order?: number
          status?: string
        }
        Update: {
          api_opening?: boolean
          code?: string
          created_at?: string
          name?: string
          sort_order?: number
          status?: string
        }
        Relationships: []
      }
      pin_attempts: {
        Row: {
          failures: number
          locked_until: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          failures?: number
          locked_until?: string | null
          user_id: string
        }
        Update: {
          failures?: number
          locked_until?: string | null
          user_id?: string
        }
        Relationships: []
      }
      platform_fees: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency: string
          id?: string
          transaction_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_fees_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          birth_city: string | null
          birth_date: string | null
          country: string | null
          created_at: string
          email: string | null
          filax_id: string | null
          first_name: string | null
          id: string
          id_document_path: string | null
          id_document_type: string | null
          is_demo: boolean
          kyc_status: string
          kyc_validated_at: string | null
          last_name: string | null
          middle_name: string | null
          partner_bank: string | null
          partner_subaccount: string | null
          phone: string | null
          selfie_path: string | null
          two_factor: boolean
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          birth_city?: string | null
          birth_date?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          filax_id?: string | null
          first_name?: string | null
          id?: string
          id_document_path?: string | null
          id_document_type?: string | null
          is_demo?: boolean
          kyc_status?: string
          kyc_validated_at?: string | null
          last_name?: string | null
          middle_name?: string | null
          partner_bank?: string | null
          partner_subaccount?: string | null
          phone?: string | null
          selfie_path?: string | null
          two_factor?: boolean
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          avatar_path?: string | null
          birth_city?: string | null
          birth_date?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          filax_id?: string | null
          first_name?: string | null
          id?: string
          id_document_path?: string | null
          id_document_type?: string | null
          is_demo?: boolean
          kyc_status?: string
          kyc_validated_at?: string | null
          last_name?: string | null
          middle_name?: string | null
          partner_bank?: string | null
          partner_subaccount?: string | null
          phone?: string | null
          selfie_path?: string | null
          two_factor?: boolean
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          account_id: string
          amount: number
          confirmed_at: string | null
          counterparty: string | null
          created_at: string
          failure_reason: string | null
          fee: number
          id: string
          idempotency_key: string | null
          label: string | null
          method: string | null
          status: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          confirmed_at?: string | null
          counterparty?: string | null
          created_at?: string
          failure_reason?: string | null
          fee?: number
          id?: string
          idempotency_key?: string | null
          label?: string | null
          method?: string | null
          status?: string
          type: string
          user_id: string
        }
        Update: {
          account_id?: string
          amount?: number
          confirmed_at?: string | null
          counterparty?: string | null
          created_at?: string
          failure_reason?: string | null
          fee?: number
          id?: string
          idempotency_key?: string | null
          label?: string | null
          method?: string | null
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      user_security: {
        Row: {
          pin_hash: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          pin_hash?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          pin_hash?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_outflow: {
        Args: {
          _account: string
          _amount: number
          _destination?: string
          _global_pin?: string
          _idempotency_key?: string
          _operation: string
          _pin?: string
          _related?: string
        }
        Returns: Json
      }
      admin_adjust_balance: {
        Args: { _account: string; _new_balance: number; _reason: string }
        Returns: string
      }
      admin_client_detail: { Args: { _user: string }; Returns: Json }
      admin_confirm_deposit: { Args: { _tx: string }; Returns: undefined }
      admin_create_group: {
        Args: {
          _category: string
          _currency: string
          _deadline: string
          _name: string
          _owner: string
          _target: number
        }
        Returns: string
      }
      admin_create_incident: {
        Args: { _details: string; _severity: string; _title: string }
        Returns: string
      }
      admin_decide_kyc: {
        Args: { _approved: boolean; _user: string }
        Returns: undefined
      }
      admin_decide_withdrawal: {
        Args: { _approved: boolean; _id: string }
        Returns: undefined
      }
      admin_delete_group: { Args: { _id: string }; Returns: undefined }
      admin_delete_notification: { Args: { _id: string }; Returns: undefined }
      admin_fail_transaction: {
        Args: { _reason: string; _tx: string }
        Returns: undefined
      }
      admin_list_accounts: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance: number
          created_at: string
          currency: string
          filax_id: string
          id: string
          kind: string
          name: string
          owner: string
          status: string
          user_id: string
        }[]
      }
      admin_list_accounts_detail: {
        Args: Record<PropertyKey, never>
        Returns: {
          available_balance: number
          balance: number
          bank_account_number: string
          country: string
          created_at: string
          currency: string
          filax_id: string
          id: string
          kind: string
          name: string
          owner: string
          reserved_balance: number
          status: string
          user_id: string
        }[]
      }
      admin_list_clients: {
        Args: Record<PropertyKey, never>
        Returns: {
          accounts: Json
          created_at: string
          email: string
          filax_id: string
          first_name: string
          groups_count: number
          kyc_status: string
          last_name: string
          last_tx_at: string
          phone: string
          tx_count: number
          user_id: string
        }[]
      }
      admin_list_disputes: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          filax_id: string
          id: string
          owner: string
          reason: string
          resolution: string
          status: string
          transaction_id: string
          tx_amount: number
          tx_label: string
        }[]
      }
      admin_list_groups: {
        Args: Record<PropertyKey, never>
        Returns: {
          category: string
          collected: number
          contributions_count: number
          created_at: string
          currency: string
          deadline: string
          id: string
          members_count: number
          name: string
          owner_filax_id: string
          owner_id: string
          owner_name: string
          target: number
          withdrawals_count: number
        }[]
      }
      admin_list_kyc: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          filax_id: string
          first_name: string
          id_document_path: string
          id_document_type: string
          kyc_status: string
          last_name: string
          selfie_path: string
          updated_at: string
          user_id: string
        }[]
      }
      admin_list_notifications: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          created_at: string
          id: string
          read: boolean
          recipient: string
          title: string
        }[]
      }
      admin_list_transactions: {
        Args: { _status?: string }
        Returns: {
          account: string
          amount: number
          created_at: string
          currency: string
          failure_reason: string
          fee: number
          filax_id: string
          id: string
          label: string
          method: string
          owner: string
          status: string
          type: string
          user_id: string
        }[]
      }
      admin_list_withdrawals: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount: number
          collected: number
          created_at: string
          currency: string
          group_name: string
          id: string
          reason: string
          requester: string
          status: string
        }[]
      }
      admin_reconciliation: {
        Args: Record<PropertyKey, never>
        Returns: {
          currency: string
          fees: number
          gap: number
          ledger_net: number
          pending_amount: number
          pending_count: number
          total_balance: number
        }[]
      }
      admin_refund_transaction: {
        Args: { _reason: string; _tx: string }
        Returns: undefined
      }
      admin_resolve_dispute: {
        Args: { _accepted: boolean; _id: string; _resolution: string }
        Returns: undefined
      }
      admin_resolve_incident: { Args: { _id: string }; Returns: undefined }
      admin_send_notification: {
        Args: { _body: string; _title: string; _user: string }
        Returns: number
      }
      admin_set_account_status: {
        Args: { _account: string; _status: string }
        Returns: undefined
      }
      admin_set_bank_account_number: {
        Args: { _account: string; _number: string }
        Returns: undefined
      }
      admin_set_country: {
        Args: { _country: string; _user: string }
        Returns: undefined
      }
      admin_update_group: {
        Args: {
          _category: string
          _deadline: string
          _id: string
          _name: string
          _target: number
        }
        Returns: undefined
      }
      check_pin: { Args: { _pin: string }; Returns: boolean }
      contribute: {
        Args: { _amount: number; _from: string; _group: string }
        Returns: undefined
      }
      create_subaccount: {
        Args: {
          _locked_until?: string
          _name: string
          _parent: string
          _pin: string
          _target: number
          _visual: string
        }
        Returns: string
      }
      deposit: {
        Args: { _account: string; _amount: number; _method: string }
        Returns: string
      }
      execute_contribution: {
        Args: { _amount: number; _from: string; _group: string }
        Returns: string
      }
      execute_goal_fund: {
        Args: { _amount: number; _from: string; _goal: string }
        Returns: string
      }
      filax_fee: { Args: { _amount: number }; Returns: number }
      finance_fee: {
        Args: {
          _amount: number
          _currency: string
          _method: string
          _operation: string
        }
        Returns: number
      }
      find_recipient: {
        Args: { _identifier: string }
        Returns: {
          filax_id: string
          name: string
        }[]
      }
      fund_goal: {
        Args: { _amount: number; _from: string; _goal: string }
        Returns: undefined
      }
      group_member_list: {
        Args: { _group: string }
        Returns: {
          contributed: number
          filax_id: string
          is_owner: boolean
          joined_at: string
          name: string
          user_id: string
        }[]
      }
      has_pin: { Args: Record<PropertyKey, never>; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      invite_to_group: {
        Args: { _group: string; _identifier: string }
        Returns: string
      }
      is_group_member: {
        Args: { _group: string; _user: string }
        Returns: boolean
      }
      kyc_ok: { Args: { _user: string }; Returns: boolean }
      leave_group: { Args: { _group: string }; Returns: undefined }
      ledger_integrity: {
        Args: Record<PropertyKey, never>
        Returns: {
          broken_hash_count: number
          journal_count: number
          unbalanced_count: number
        }[]
      }
      operation_fingerprint: {
        Args: {
          _account: string
          _amount: number
          _destination: string
          _operation: string
          _related: string
        }
        Returns: string
      }
      owner_update_group: {
        Args: { _deadline: string; _id: string; _name: string; _target: number }
        Returns: undefined
      }
      pin_failure: { Args: Record<PropertyKey, never>; Returns: undefined }
      post_journal: {
        Args: {
          _lines: Json
          _metadata?: Json
          _operation: string
          _tx: string
          _user: string
        }
        Returns: string
      }
      public_profile: {
        Args: { _username: string }
        Returns: {
          filax_id: string
          first_name: string
          last_name: string
        }[]
      }
      record_outflow_failure: {
        Args: {
          _account: string
          _amount: number
          _destination?: string
          _operation: string
          _reason: string
        }
        Returns: undefined
      }
      release_expired_account_locks: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      request_deposit: {
        Args: {
          _account: string
          _amount: number
          _idempotency_key?: string
          _method: string
        }
        Returns: string
      }
      request_group_withdrawal: {
        Args: {
          _account: string
          _amount: number
          _group: string
          _reason: string
        }
        Returns: string
      }
      require_kyc: { Args: Record<PropertyKey, never>; Returns: undefined }
      set_account_visual: {
        Args: { _account: string; _visual: string }
        Returns: undefined
      }
      set_pin: { Args: { _pin: string }; Returns: undefined }
      submit_bank_opening_request: {
        Args: {
          _bank_code: string
          _client_key: string
          _consent_version: string
          _currencies: string[]
          _custody_acknowledged: boolean
          _privacy_accepted: boolean
          _request_terms_accepted: boolean
        }
        Returns: Json
      }
      submit_kyc: {
        Args: { _doc_path: string; _doc_type: string; _selfie_path: string }
        Returns: undefined
      }
      submit_selfie: { Args: { _selfie_path: string }; Returns: undefined }
      transfer: {
        Args: {
          _amount: number
          _from: string
          _pin: string
          _to_filax_id: string
        }
        Returns: string
      }
      transfer_external: {
        Args: { _amount: number; _from: string; _label: string; _pin: string }
        Returns: string
      }
      valid_account_visual: { Args: { _key: string }; Returns: boolean }
      validate_kyc: {
        Args: { _approved: boolean; _user: string }
        Returns: undefined
      }
      withdraw: {
        Args: { _account: string; _amount: number; _method: string }
        Returns: string
      }
      write_audit: {
        Args: { _action: string; _details: Json; _target: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
