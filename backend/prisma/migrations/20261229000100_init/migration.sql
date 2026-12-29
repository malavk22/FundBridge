-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('FOUNDER_OWNER', 'FOUNDER_MEMBER', 'INVESTOR_OWNER', 'INVESTOR_ANALYST', 'VERIFIER', 'ADMIN');

-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('ACTIVE', 'SUSPENDED', 'BANNED');

-- CreateEnum
CREATE TYPE "otp_purpose" AS ENUM ('EMAIL_VERIFY', 'PHONE_VERIFY', 'LOGIN');

-- CreateEnum
CREATE TYPE "org_kind" AS ENUM ('STARTUP', 'INVESTOR');

-- CreateEnum
CREATE TYPE "org_permission" AS ENUM ('OWNER', 'EDITOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "stage_code" AS ENUM ('IDEA', 'MVP', 'PRE_REVENUE', 'EARLY_REVENUE', 'GROWTH', 'SCALE');

-- CreateEnum
CREATE TYPE "startup_entity_type" AS ENUM ('PVT_LTD', 'LLP', 'PARTNERSHIP', 'PROPRIETORSHIP', 'SECTION_8', 'TRUST_SOCIETY', 'INDIVIDUAL');

-- CreateEnum
CREATE TYPE "business_type" AS ENUM ('B2B', 'B2C', 'B2B2C', 'D2C', 'MARKETPLACE', 'SAAS', 'OTHER');

-- CreateEnum
CREATE TYPE "visibility" AS ENUM ('PUBLIC', 'VERIFIED_INVESTORS', 'CONNECTIONS_ONLY');

-- CreateEnum
CREATE TYPE "ip_kind" AS ENUM ('PATENT', 'TRADEMARK', 'COPYRIGHT', 'DESIGN');

-- CreateEnum
CREATE TYPE "ip_status" AS ENUM ('FILED', 'GRANTED');

-- CreateEnum
CREATE TYPE "achievement_kind" AS ENUM ('AWARD', 'INCUBATOR', 'GRANT', 'MEDIA', 'PILOT', 'PARTNERSHIP', 'TENDER');

-- CreateEnum
CREATE TYPE "risk_kind" AS ENUM ('LEGAL_CASE', 'LICENCE', 'KEY_RISK', 'ESG');

-- CreateEnum
CREATE TYPE "version_entity_type" AS ENUM ('STARTUP', 'INVESTOR', 'ROUND');

-- CreateEnum
CREATE TYPE "investor_type" AS ENUM ('ANGEL', 'ANGEL_NETWORK', 'VC_FUND', 'CVC', 'FAMILY_OFFICE', 'CSR_FUND', 'GOVT_SCHEME', 'DEBT_LENDER', 'INCUBATOR');

-- CreateEnum
CREATE TYPE "aif_category" AS ENUM ('CAT_I', 'CAT_II', 'CAT_III');

-- CreateEnum
CREATE TYPE "budget_band" AS ENUM ('LT_1CR', '1_10CR', '10_100CR', 'GT_100CR');

-- CreateEnum
CREATE TYPE "amount_band" AS ENUM ('LT_25L', '25L_1CR', '1_5CR', 'GT_5CR');

-- CreateEnum
CREATE TYPE "board_seat" AS ENUM ('NEVER', 'SOMETIMES', 'ALWAYS');

-- CreateEnum
CREATE TYPE "investor_pref_kind" AS ENUM ('SECTOR', 'STAGE', 'LOCATION', 'INSTRUMENT', 'BUSINESS_TYPE', 'AVOID_SECTOR');

-- CreateEnum
CREATE TYPE "portfolio_status" AS ENUM ('ACTIVE', 'ACQUIRED', 'IPO', 'SHUT_DOWN', 'WRITTEN_OFF');

-- CreateEnum
CREATE TYPE "exit_kind" AS ENUM ('ACQUISITION', 'IPO', 'BUYBACK', 'SECONDARY');

-- CreateEnum
CREATE TYPE "round_status" AS ENUM ('DRAFT', 'OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "instrument" AS ENUM ('EQUITY', 'SAFE', 'CONVERTIBLE_NOTE', 'DEBT', 'GRANT');

-- CreateEnum
CREATE TYPE "fund_usage_category" AS ENUM ('PRODUCT', 'HIRING', 'MARKETING', 'OPERATIONS', 'CAPEX', 'OTHER');

-- CreateEnum
CREATE TYPE "commitment_status" AS ENUM ('STATED', 'CONFIRMED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "search_target" AS ENUM ('STARTUPS', 'INVESTORS');

-- CreateEnum
CREATE TYPE "request_status" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'WITHDRAWN', 'EXPIRED');

-- CreateEnum
CREATE TYPE "thread_kind" AS ENUM ('DIRECT', 'GROUP');

-- CreateEnum
CREATE TYPE "meeting_mode" AS ENUM ('ONLINE', 'IN_PERSON');

-- CreateEnum
CREATE TYPE "meeting_status" AS ENUM ('SCHEDULED', 'CANCELLED', 'COMPLETED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "attendee_response" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

-- CreateEnum
CREATE TYPE "scan_status" AS ENUM ('PENDING', 'CLEAN', 'INFECTED');

-- CreateEnum
CREATE TYPE "share_mode" AS ENUM ('VIEW_ONLY', 'DOWNLOAD_ALLOWED');

-- CreateEnum
CREATE TYPE "access_request_status" AS ENUM ('PENDING', 'APPROVED', 'DENIED');

-- CreateEnum
CREATE TYPE "access_action" AS ENUM ('VIEW', 'DOWNLOAD', 'SHARE', 'REVOKE');

-- CreateEnum
CREATE TYPE "deal_stage" AS ENUM ('INTERESTED', 'CONTACTED', 'MEETING', 'DUE_DILIGENCE', 'TERM_SHEET', 'CLOSE_PENDING', 'CLOSED_WON', 'CLOSED_LOST');

-- CreateEnum
CREATE TYPE "dd_item_status" AS ENUM ('REQUESTED', 'UPLOADED', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "verification_level" AS ENUM ('L1_IDENTITY', 'L2_BUSINESS', 'L3_RECOGNITION', 'L3_INVESTOR', 'L4_FINANCIALS');

-- CreateEnum
CREATE TYPE "verification_status" AS ENUM ('PENDING', 'AUTO_CHECK_FAILED', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'NEEDS_INFO');

-- CreateEnum
CREATE TYPE "report_target_type" AS ENUM ('USER', 'ORG', 'MESSAGE', 'REVIEW', 'FILE');

-- CreateEnum
CREATE TYPE "report_reason" AS ENUM ('SPAM', 'FAKE', 'ABUSE', 'FRAUD', 'OTHER');

-- CreateEnum
CREATE TYPE "report_status" AS ENUM ('OPEN', 'DISMISSED', 'ACTIONED');

-- CreateEnum
CREATE TYPE "moderation_action_type" AS ENUM ('WARN', 'SUSPEND', 'BAN', 'UNSUSPEND', 'HIDE_CONTENT');

-- CreateEnum
CREATE TYPE "email_status" AS ENUM ('QUEUED', 'SENT', 'FAILED');

-- CreateTable
CREATE TABLE "audit_events" (
    "id" BIGSERIAL NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor_user_id" TEXT,
    "actor_org_id" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT,
    "entity_id" TEXT,
    "ip" TEXT,
    "user_agent" TEXT,
    "details" JSONB,
    "prev_hash" TEXT,
    "hash" TEXT NOT NULL,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT,
    "avatar_key" TEXT,
    "role" "user_role" NOT NULL,
    "email_verified_at" TIMESTAMP(3),
    "phone_verified_at" TIMESTAMP(3),
    "totp_enabled" BOOLEAN NOT NULL DEFAULT false,
    "totp_secret_enc" TEXT,
    "status" "user_status" NOT NULL DEFAULT 'ACTIVE',
    "failed_login_count" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMP(3),
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "refresh_token_hash" TEXT NOT NULL,
    "family_id" UUID NOT NULL,
    "user_agent" TEXT,
    "ip" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otp_codes" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "purpose" "otp_purpose" NOT NULL,
    "code_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_resets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_resets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "backup_codes" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "code_hash" TEXT NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "backup_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connection_requests" (
    "id" UUID NOT NULL,
    "from_org_id" UUID NOT NULL,
    "to_org_id" UUID NOT NULL,
    "from_user_id" UUID NOT NULL,
    "round_id" UUID,
    "note" VARCHAR(500) NOT NULL,
    "status" "request_status" NOT NULL DEFAULT 'PENDING',
    "decline_reason" TEXT,
    "responded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "connection_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connections" (
    "id" UUID NOT NULL,
    "startup_org_id" UUID NOT NULL,
    "investor_org_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blocks" (
    "id" UUID NOT NULL,
    "blocker_user_id" UUID NOT NULL,
    "blocked_user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "threads" (
    "id" UUID NOT NULL,
    "connection_id" UUID,
    "kind" "thread_kind" NOT NULL,
    "title" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_message_at" TIMESTAMP(3),

    CONSTRAINT "threads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "thread_members" (
    "id" UUID NOT NULL,
    "thread_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "last_read_at" TIMESTAMP(3),
    "muted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "thread_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL,
    "thread_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "attachment_file_id" UUID,
    "edited_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "folders" (
    "id" UUID NOT NULL,
    "round_id" UUID NOT NULL,
    "parent_id" UUID,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "folders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "files" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "folder_id" UUID,
    "uploaded_by" UUID NOT NULL,
    "original_name" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "scan_status" "scan_status" NOT NULL DEFAULT 'PENDING',
    "current_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file_versions" (
    "id" UUID NOT NULL,
    "file_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "storage_key" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "uploaded_by" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "file_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "share_grants" (
    "id" UUID NOT NULL,
    "folder_id" UUID NOT NULL,
    "investor_org_id" UUID NOT NULL,
    "mode" "share_mode" NOT NULL,
    "watermark" BOOLEAN NOT NULL DEFAULT true,
    "expires_at" TIMESTAMP(3),
    "granted_by" UUID NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "share_grants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access_requests" (
    "id" UUID NOT NULL,
    "round_id" UUID NOT NULL,
    "investor_org_id" UUID NOT NULL,
    "requested_by" UUID NOT NULL,
    "message" TEXT,
    "status" "access_request_status" NOT NULL DEFAULT 'PENDING',
    "decided_by" UUID,
    "decided_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "access_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access_logs" (
    "id" UUID NOT NULL,
    "file_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "action" "access_action" NOT NULL,
    "seconds_viewed" INTEGER NOT NULL DEFAULT 0,
    "ip" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "access_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nda_signatures" (
    "id" UUID NOT NULL,
    "round_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "doc_sha256" TEXT NOT NULL,
    "signed_name" TEXT NOT NULL,
    "ip" TEXT,
    "user_agent" TEXT,
    "signed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nda_signatures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deals" (
    "id" UUID NOT NULL,
    "startup_org_id" UUID NOT NULL,
    "investor_org_id" UUID NOT NULL,
    "round_id" UUID,
    "stage" "deal_stage" NOT NULL DEFAULT 'INTERESTED',
    "close_proposed_by_org_id" UUID,
    "lost_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "deals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deal_stage_history" (
    "id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "from_stage" "deal_stage",
    "to_stage" "deal_stage" NOT NULL,
    "changed_by" UUID NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deal_stage_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deal_notes" (
    "id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deal_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dd_templates" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "owner_org_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dd_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dd_template_items" (
    "id" UUID NOT NULL,
    "template_id" UUID NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dd_template_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dd_items" (
    "id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" "dd_item_status" NOT NULL DEFAULT 'REQUESTED',
    "file_id" UUID,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dd_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "investor_profiles" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "investor_type" "investor_type" NOT NULL,
    "sebi_reg_number" TEXT,
    "aif_category" "aif_category",
    "is_accredited" BOOLEAN NOT NULL DEFAULT false,
    "years_investing" INTEGER,
    "thesis" TEXT,
    "must_haves" TEXT,
    "ticket_min_paise" BIGINT,
    "ticket_max_paise" BIGINT,
    "typical_cheque_paise" BIGINT,
    "yearly_budget_band" "budget_band",
    "deals_per_year" INTEGER,
    "open_to_invest" BOOLEAN NOT NULL DEFAULT true,
    "leads_rounds" BOOLEAN NOT NULL DEFAULT false,
    "board_seat" "board_seat",
    "follow_on_policy" TEXT,
    "decision_process" TEXT,
    "typical_timeline_days" INTEGER,
    "docs_usually_needed" TEXT,
    "typical_terms" TEXT,
    "expertise" TEXT[],
    "search_vector" tsvector,
    "completeness_pct" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "investor_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "investor_preferences" (
    "id" UUID NOT NULL,
    "investor_id" UUID NOT NULL,
    "kind" "investor_pref_kind" NOT NULL,
    "ref_id" UUID,
    "value" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "investor_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_items" (
    "id" UUID NOT NULL,
    "investor_id" UUID NOT NULL,
    "company_name" TEXT NOT NULL,
    "sector_id" UUID,
    "stage_at_entry_id" UUID,
    "year" INTEGER,
    "amount_band" "amount_band",
    "status" "portfolio_status" NOT NULL DEFAULT 'ACTIVE',
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "co_investors_text" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "portfolio_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exits" (
    "id" UUID NOT NULL,
    "investor_id" UUID NOT NULL,
    "portfolio_item_id" UUID NOT NULL,
    "kind" "exit_kind" NOT NULL,
    "year" INTEGER,
    "multiple" DECIMAL(8,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sectors" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "parent_id" UUID,
    "nic_code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sectors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stages" (
    "id" UUID NOT NULL,
    "code" "stage_code" NOT NULL,
    "label" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "locations" (
    "id" UUID NOT NULL,
    "state" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "lgd_code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doc_types" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "doc_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "match_scores" (
    "id" UUID NOT NULL,
    "investor_id" UUID NOT NULL,
    "round_id" UUID NOT NULL,
    "total" INTEGER NOT NULL,
    "breakdown" JSONB NOT NULL,
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "match_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_searches" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "target" "search_target" NOT NULL,
    "name" TEXT NOT NULL,
    "filters" JSONB NOT NULL,
    "alert_enabled" BOOLEAN NOT NULL DEFAULT false,
    "last_alert_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_searches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shortlists" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shortlists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shortlist_items" (
    "id" UUID NOT NULL,
    "shortlist_id" UUID NOT NULL,
    "target_org_id" UUID NOT NULL,
    "note" TEXT,
    "tags" TEXT[],
    "added_by" UUID NOT NULL,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shortlist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_views" (
    "id" UUID NOT NULL,
    "viewer_org_id" UUID NOT NULL,
    "viewed_org_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profile_views_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "availability_slots" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    "timezone" TEXT NOT NULL,
    "mode" "meeting_mode" NOT NULL,
    "location_or_link" TEXT,
    "is_booked" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "availability_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meetings" (
    "id" UUID NOT NULL,
    "slot_id" UUID,
    "deal_id" UUID NOT NULL,
    "organizer_user_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "agenda" TEXT,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    "mode" "meeting_mode" NOT NULL,
    "location_or_link" TEXT,
    "status" "meeting_status" NOT NULL DEFAULT 'SCHEDULED',
    "cancel_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "meetings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meeting_attendees" (
    "id" UUID NOT NULL,
    "meeting_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "response" "attendee_response" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "meeting_attendees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "deal_id" UUID NOT NULL,
    "author_org_id" UUID NOT NULL,
    "author_user_id" UUID NOT NULL,
    "target_org_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "body" VARCHAR(1000),
    "tags" TEXT[],
    "reply_body" TEXT,
    "replied_at" TIMESTAMP(3),
    "is_hidden" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" UUID NOT NULL,
    "reporter_user_id" UUID NOT NULL,
    "target_type" "report_target_type" NOT NULL,
    "target_id" UUID NOT NULL,
    "reason" "report_reason" NOT NULL,
    "details" TEXT,
    "status" "report_status" NOT NULL DEFAULT 'OPEN',
    "handled_by" UUID,
    "handled_at" TIMESTAMP(3),
    "outcome_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moderation_actions" (
    "id" UUID NOT NULL,
    "admin_id" UUID NOT NULL,
    "target_user_id" UUID,
    "target_org_id" UUID,
    "action" "moderation_action_type" NOT NULL,
    "reason" TEXT,
    "until" TIMESTAMP(3),
    "report_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moderation_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "link" TEXT,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_prefs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "email_enabled" BOOLEAN NOT NULL DEFAULT true,
    "in_app_enabled" BOOLEAN NOT NULL DEFAULT true,
    "digest" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_prefs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_outbox" (
    "id" UUID NOT NULL,
    "to_email" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "email_status" NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organisations" (
    "id" UUID NOT NULL,
    "kind" "org_kind" NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "logo_key" TEXT,
    "website" TEXT,
    "city" TEXT,
    "state" TEXT,
    "country" TEXT NOT NULL DEFAULT 'IN',
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "organisations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "org_members" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "permission" "org_permission" NOT NULL,
    "title" TEXT,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "org_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "org_invites" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "permission" "org_permission" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "invited_by" UUID NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "accepted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "org_invites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "funding_rounds" (
    "id" UUID NOT NULL,
    "startup_id" UUID NOT NULL,
    "status" "round_status" NOT NULL DEFAULT 'DRAFT',
    "amount_paise" BIGINT NOT NULL,
    "instrument" "instrument" NOT NULL,
    "pre_money_paise" BIGINT,
    "min_ticket_paise" BIGINT NOT NULL,
    "close_date" DATE,
    "milestones" TEXT,
    "exit_route" TEXT,
    "opened_at" TIMESTAMP(3),
    "closed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "funding_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fund_usage" (
    "id" UUID NOT NULL,
    "round_id" UUID NOT NULL,
    "category" "fund_usage_category" NOT NULL,
    "pct" DECIMAL(5,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fund_usage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "soft_commitments" (
    "id" UUID NOT NULL,
    "round_id" UUID NOT NULL,
    "investor_org_id" UUID NOT NULL,
    "amount_paise" BIGINT NOT NULL,
    "status" "commitment_status" NOT NULL DEFAULT 'STATED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "soft_commitments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "startup_profiles" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "legal_name" TEXT NOT NULL,
    "entity_type" "startup_entity_type",
    "cin_or_llpin" TEXT,
    "gstin" TEXT,
    "dpiit_number" TEXT,
    "udyam_number" TEXT,
    "founded_year" INTEGER,
    "tagline" VARCHAR(120),
    "description" TEXT,
    "sector_id" UUID,
    "sub_sector_id" UUID,
    "business_type" "business_type",
    "stage_id" UUID,
    "location_id" UUID,
    "team_size" INTEGER,
    "website" TEXT,
    "demo_video_url" TEXT,
    "problem" TEXT,
    "solution" TEXT,
    "unique_value" TEXT,
    "revenue_model" TEXT,
    "pricing" TEXT,
    "target_customer" TEXT,
    "gtm_plan" TEXT,
    "trl" INTEGER,
    "tam_paise" BIGINT,
    "sam_paise" BIGINT,
    "som_paise" BIGINT,
    "market_sources" TEXT,
    "competitors" TEXT,
    "privacy_basics" "visibility" NOT NULL DEFAULT 'PUBLIC',
    "privacy_team" "visibility" NOT NULL DEFAULT 'VERIFIED_INVESTORS',
    "privacy_traction" "visibility" NOT NULL DEFAULT 'VERIFIED_INVESTORS',
    "privacy_financials" "visibility" NOT NULL DEFAULT 'CONNECTIONS_ONLY',
    "completeness_pct" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "search_vector" tsvector,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "startup_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "founders" (
    "id" UUID NOT NULL,
    "startup_id" UUID NOT NULL,
    "user_id" UUID,
    "full_name" TEXT NOT NULL,
    "role_title" TEXT NOT NULL,
    "is_full_time" BOOLEAN NOT NULL DEFAULT true,
    "education" JSONB,
    "years_experience" INTEGER,
    "domain_years" INTEGER,
    "past_roles" JSONB,
    "past_startups_count" INTEGER NOT NULL DEFAULT 0,
    "past_exits_count" INTEGER NOT NULL DEFAULT 0,
    "linkedin_url" TEXT,
    "equity_pct" DECIMAL(5,2),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "founders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "startup_ip" (
    "id" UUID NOT NULL,
    "startup_id" UUID NOT NULL,
    "kind" "ip_kind" NOT NULL,
    "number" TEXT,
    "title" TEXT NOT NULL,
    "status" "ip_status" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "startup_ip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metric_snapshots" (
    "id" UUID NOT NULL,
    "startup_id" UUID NOT NULL,
    "month" DATE NOT NULL,
    "mrr_paise" BIGINT,
    "revenue_paise" BIGINT,
    "customers" INTEGER,
    "active_users" INTEGER,
    "churn_pct" DECIMAL(5,2),
    "cac_paise" BIGINT,
    "ltv_paise" BIGINT,
    "gross_margin_pct" DECIMAL(5,2),
    "burn_paise" BIGINT,
    "cash_paise" BIGINT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "metric_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_statements" (
    "id" UUID NOT NULL,
    "startup_id" UUID NOT NULL,
    "fiscal_year" TEXT NOT NULL,
    "revenue_paise" BIGINT,
    "profit_paise" BIGINT,
    "is_audited" BOOLEAN NOT NULL DEFAULT false,
    "file_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_statements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prior_funding" (
    "id" UUID NOT NULL,
    "startup_id" UUID NOT NULL,
    "round_name" TEXT NOT NULL,
    "amount_paise" BIGINT,
    "date" DATE,
    "investors_text" TEXT,
    "valuation_paise" BIGINT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prior_funding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "achievements" (
    "id" UUID NOT NULL,
    "startup_id" UUID NOT NULL,
    "kind" "achievement_kind" NOT NULL,
    "title" TEXT NOT NULL,
    "issuer" TEXT,
    "date" DATE,
    "url" TEXT,
    "proof_file_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "startup_risks" (
    "id" UUID NOT NULL,
    "startup_id" UUID NOT NULL,
    "kind" "risk_kind" NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "startup_risks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_versions" (
    "id" UUID NOT NULL,
    "entity_type" "version_entity_type" NOT NULL,
    "entity_id" UUID NOT NULL,
    "changed_by" UUID NOT NULL,
    "changes" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profile_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_requests" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "level" "verification_level" NOT NULL,
    "status" "verification_status" NOT NULL DEFAULT 'PENDING',
    "auto_checks" JSONB,
    "reviewer_id" UUID,
    "reviewer_note" TEXT,
    "decided_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_proofs" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "doc_type_id" UUID,
    "file_id" UUID,
    "declared_value" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_proofs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "badges" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "user_id" UUID,
    "level" "verification_level" NOT NULL,
    "granted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),
    "request_id" UUID,

    CONSTRAINT "badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trust_scores" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "total" INTEGER NOT NULL,
    "breakdown" JSONB NOT NULL,
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trust_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "org_stats" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "requests_received" INTEGER NOT NULL DEFAULT 0,
    "requests_accepted" INTEGER NOT NULL DEFAULT 0,
    "response_rate_pct" DECIMAL(5,2),
    "median_response_hours" DECIMAL(8,2),
    "meetings_held" INTEGER NOT NULL DEFAULT 0,
    "avg_days_to_decision" DECIMAL(8,2),
    "ghosting_count" INTEGER NOT NULL DEFAULT 0,
    "profile_views_30d" INTEGER NOT NULL DEFAULT 0,
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "org_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audit_events_occurred_at_idx" ON "audit_events"("occurred_at");

-- CreateIndex
CREATE INDEX "audit_events_actor_user_id_idx" ON "audit_events"("actor_user_id");

-- CreateIndex
CREATE INDEX "audit_events_action_idx" ON "audit_events"("action");

-- CreateIndex
CREATE INDEX "audit_events_entity_type_entity_id_idx" ON "audit_events"("entity_type", "entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_status_idx" ON "users"("role", "status");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_refresh_token_hash_key" ON "sessions"("refresh_token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_family_id_idx" ON "sessions"("family_id");

-- CreateIndex
CREATE INDEX "otp_codes_user_id_purpose_idx" ON "otp_codes"("user_id", "purpose");

-- CreateIndex
CREATE UNIQUE INDEX "password_resets_token_hash_key" ON "password_resets"("token_hash");

-- CreateIndex
CREATE INDEX "password_resets_user_id_idx" ON "password_resets"("user_id");

-- CreateIndex
CREATE INDEX "backup_codes_user_id_idx" ON "backup_codes"("user_id");

-- CreateIndex
CREATE INDEX "connection_requests_from_org_id_status_idx" ON "connection_requests"("from_org_id", "status");

-- CreateIndex
CREATE INDEX "connection_requests_to_org_id_status_idx" ON "connection_requests"("to_org_id", "status");

-- CreateIndex
CREATE INDEX "connection_requests_from_user_id_created_at_idx" ON "connection_requests"("from_user_id", "created_at");

-- CreateIndex
CREATE INDEX "connection_requests_round_id_idx" ON "connection_requests"("round_id");

-- CreateIndex
CREATE UNIQUE INDEX "connections_request_id_key" ON "connections"("request_id");

-- CreateIndex
CREATE INDEX "connections_investor_org_id_idx" ON "connections"("investor_org_id");

-- CreateIndex
CREATE UNIQUE INDEX "connections_startup_org_id_investor_org_id_key" ON "connections"("startup_org_id", "investor_org_id");

-- CreateIndex
CREATE INDEX "blocks_blocked_user_id_idx" ON "blocks"("blocked_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "blocks_blocker_user_id_blocked_user_id_key" ON "blocks"("blocker_user_id", "blocked_user_id");

-- CreateIndex
CREATE INDEX "threads_connection_id_idx" ON "threads"("connection_id");

-- CreateIndex
CREATE INDEX "thread_members_user_id_idx" ON "thread_members"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "thread_members_thread_id_user_id_key" ON "thread_members"("thread_id", "user_id");

-- CreateIndex
CREATE INDEX "messages_thread_id_created_at_idx" ON "messages"("thread_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "messages_sender_id_idx" ON "messages"("sender_id");

-- CreateIndex
CREATE INDEX "messages_attachment_file_id_idx" ON "messages"("attachment_file_id");

-- CreateIndex
CREATE INDEX "folders_round_id_idx" ON "folders"("round_id");

-- CreateIndex
CREATE INDEX "folders_parent_id_idx" ON "folders"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "files_storage_key_key" ON "files"("storage_key");

-- CreateIndex
CREATE INDEX "files_org_id_idx" ON "files"("org_id");

-- CreateIndex
CREATE INDEX "files_folder_id_idx" ON "files"("folder_id");

-- CreateIndex
CREATE INDEX "files_uploaded_by_idx" ON "files"("uploaded_by");

-- CreateIndex
CREATE INDEX "file_versions_uploaded_by_idx" ON "file_versions"("uploaded_by");

-- CreateIndex
CREATE UNIQUE INDEX "file_versions_file_id_version_key" ON "file_versions"("file_id", "version");

-- CreateIndex
CREATE INDEX "share_grants_folder_id_idx" ON "share_grants"("folder_id");

-- CreateIndex
CREATE INDEX "share_grants_investor_org_id_idx" ON "share_grants"("investor_org_id");

-- CreateIndex
CREATE INDEX "share_grants_granted_by_idx" ON "share_grants"("granted_by");

-- CreateIndex
CREATE INDEX "share_grants_expires_at_idx" ON "share_grants"("expires_at");

-- CreateIndex
CREATE INDEX "access_requests_round_id_status_idx" ON "access_requests"("round_id", "status");

-- CreateIndex
CREATE INDEX "access_requests_investor_org_id_idx" ON "access_requests"("investor_org_id");

-- CreateIndex
CREATE INDEX "access_requests_requested_by_idx" ON "access_requests"("requested_by");

-- CreateIndex
CREATE INDEX "access_requests_decided_by_idx" ON "access_requests"("decided_by");

-- CreateIndex
CREATE INDEX "access_logs_file_id_created_at_idx" ON "access_logs"("file_id", "created_at");

-- CreateIndex
CREATE INDEX "access_logs_user_id_idx" ON "access_logs"("user_id");

-- CreateIndex
CREATE INDEX "access_logs_org_id_idx" ON "access_logs"("org_id");

-- CreateIndex
CREATE INDEX "nda_signatures_round_id_idx" ON "nda_signatures"("round_id");

-- CreateIndex
CREATE INDEX "nda_signatures_user_id_idx" ON "nda_signatures"("user_id");

-- CreateIndex
CREATE INDEX "nda_signatures_org_id_idx" ON "nda_signatures"("org_id");

-- CreateIndex
CREATE INDEX "deals_investor_org_id_stage_idx" ON "deals"("investor_org_id", "stage");

-- CreateIndex
CREATE INDEX "deals_startup_org_id_stage_idx" ON "deals"("startup_org_id", "stage");

-- CreateIndex
CREATE INDEX "deals_round_id_idx" ON "deals"("round_id");

-- CreateIndex
CREATE INDEX "deals_close_proposed_by_org_id_idx" ON "deals"("close_proposed_by_org_id");

-- CreateIndex
CREATE UNIQUE INDEX "deals_startup_org_id_investor_org_id_round_id_key" ON "deals"("startup_org_id", "investor_org_id", "round_id");

-- CreateIndex
CREATE INDEX "deal_stage_history_deal_id_created_at_idx" ON "deal_stage_history"("deal_id", "created_at");

-- CreateIndex
CREATE INDEX "deal_stage_history_changed_by_idx" ON "deal_stage_history"("changed_by");

-- CreateIndex
CREATE INDEX "deal_notes_deal_id_org_id_idx" ON "deal_notes"("deal_id", "org_id");

-- CreateIndex
CREATE INDEX "deal_notes_org_id_idx" ON "deal_notes"("org_id");

-- CreateIndex
CREATE INDEX "deal_notes_author_id_idx" ON "deal_notes"("author_id");

-- CreateIndex
CREATE INDEX "dd_templates_owner_org_id_idx" ON "dd_templates"("owner_org_id");

-- CreateIndex
CREATE INDEX "dd_template_items_template_id_idx" ON "dd_template_items"("template_id");

-- CreateIndex
CREATE INDEX "dd_items_deal_id_idx" ON "dd_items"("deal_id");

-- CreateIndex
CREATE INDEX "dd_items_file_id_idx" ON "dd_items"("file_id");

-- CreateIndex
CREATE UNIQUE INDEX "investor_profiles_org_id_key" ON "investor_profiles"("org_id");

-- CreateIndex
CREATE INDEX "investor_profiles_investor_type_idx" ON "investor_profiles"("investor_type");

-- CreateIndex
CREATE INDEX "investor_profiles_open_to_invest_idx" ON "investor_profiles"("open_to_invest");

-- CreateIndex
CREATE INDEX "investor_profiles_is_accredited_idx" ON "investor_profiles"("is_accredited");

-- CreateIndex
CREATE UNIQUE INDEX "investor_preferences_investor_id_kind_ref_id_value_key" ON "investor_preferences"("investor_id", "kind", "ref_id", "value");

-- CreateIndex
CREATE INDEX "portfolio_items_investor_id_idx" ON "portfolio_items"("investor_id");

-- CreateIndex
CREATE INDEX "portfolio_items_sector_id_idx" ON "portfolio_items"("sector_id");

-- CreateIndex
CREATE INDEX "portfolio_items_stage_at_entry_id_idx" ON "portfolio_items"("stage_at_entry_id");

-- CreateIndex
CREATE INDEX "exits_investor_id_idx" ON "exits"("investor_id");

-- CreateIndex
CREATE INDEX "exits_portfolio_item_id_idx" ON "exits"("portfolio_item_id");

-- CreateIndex
CREATE INDEX "sectors_parent_id_idx" ON "sectors"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "stages_code_key" ON "stages"("code");

-- CreateIndex
CREATE UNIQUE INDEX "locations_state_city_key" ON "locations"("state", "city");

-- CreateIndex
CREATE UNIQUE INDEX "doc_types_code_key" ON "doc_types"("code");

-- CreateIndex
CREATE INDEX "match_scores_round_id_total_idx" ON "match_scores"("round_id", "total" DESC);

-- CreateIndex
CREATE INDEX "match_scores_investor_id_total_idx" ON "match_scores"("investor_id", "total" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "match_scores_investor_id_round_id_key" ON "match_scores"("investor_id", "round_id");

-- CreateIndex
CREATE INDEX "saved_searches_user_id_idx" ON "saved_searches"("user_id");

-- CreateIndex
CREATE INDEX "shortlists_org_id_idx" ON "shortlists"("org_id");

-- CreateIndex
CREATE INDEX "shortlists_created_by_idx" ON "shortlists"("created_by");

-- CreateIndex
CREATE INDEX "shortlist_items_target_org_id_idx" ON "shortlist_items"("target_org_id");

-- CreateIndex
CREATE INDEX "shortlist_items_added_by_idx" ON "shortlist_items"("added_by");

-- CreateIndex
CREATE UNIQUE INDEX "shortlist_items_shortlist_id_target_org_id_key" ON "shortlist_items"("shortlist_id", "target_org_id");

-- CreateIndex
CREATE INDEX "profile_views_viewer_org_id_idx" ON "profile_views"("viewer_org_id");

-- CreateIndex
CREATE INDEX "profile_views_viewed_org_id_created_at_idx" ON "profile_views"("viewed_org_id", "created_at");

-- CreateIndex
CREATE INDEX "availability_slots_owner_user_id_starts_at_idx" ON "availability_slots"("owner_user_id", "starts_at");

-- CreateIndex
CREATE INDEX "meetings_slot_id_idx" ON "meetings"("slot_id");

-- CreateIndex
CREATE INDEX "meetings_deal_id_idx" ON "meetings"("deal_id");

-- CreateIndex
CREATE INDEX "meetings_organizer_user_id_idx" ON "meetings"("organizer_user_id");

-- CreateIndex
CREATE INDEX "meetings_status_starts_at_idx" ON "meetings"("status", "starts_at");

-- CreateIndex
CREATE INDEX "meeting_attendees_user_id_idx" ON "meeting_attendees"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "meeting_attendees_meeting_id_user_id_key" ON "meeting_attendees"("meeting_id", "user_id");

-- CreateIndex
CREATE INDEX "reviews_target_org_id_idx" ON "reviews"("target_org_id");

-- CreateIndex
CREATE INDEX "reviews_author_org_id_idx" ON "reviews"("author_org_id");

-- CreateIndex
CREATE INDEX "reviews_author_user_id_idx" ON "reviews"("author_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "reviews_deal_id_author_org_id_key" ON "reviews"("deal_id", "author_org_id");

-- CreateIndex
CREATE INDEX "reports_status_created_at_idx" ON "reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "reports_target_type_target_id_idx" ON "reports"("target_type", "target_id");

-- CreateIndex
CREATE INDEX "reports_reporter_user_id_idx" ON "reports"("reporter_user_id");

-- CreateIndex
CREATE INDEX "reports_handled_by_idx" ON "reports"("handled_by");

-- CreateIndex
CREATE INDEX "moderation_actions_admin_id_idx" ON "moderation_actions"("admin_id");

-- CreateIndex
CREATE INDEX "moderation_actions_target_user_id_idx" ON "moderation_actions"("target_user_id");

-- CreateIndex
CREATE INDEX "moderation_actions_target_org_id_idx" ON "moderation_actions"("target_org_id");

-- CreateIndex
CREATE INDEX "moderation_actions_report_id_idx" ON "moderation_actions"("report_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_created_at_idx" ON "notifications"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "notifications_user_id_read_at_idx" ON "notifications"("user_id", "read_at");

-- CreateIndex
CREATE UNIQUE INDEX "notification_prefs_user_id_type_key" ON "notification_prefs"("user_id", "type");

-- CreateIndex
CREATE INDEX "email_outbox_status_created_at_idx" ON "email_outbox"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "organisations_slug_key" ON "organisations"("slug");

-- CreateIndex
CREATE INDEX "organisations_kind_idx" ON "organisations"("kind");

-- CreateIndex
CREATE INDEX "organisations_created_by_idx" ON "organisations"("created_by");

-- CreateIndex
CREATE INDEX "organisations_state_city_idx" ON "organisations"("state", "city");

-- CreateIndex
CREATE UNIQUE INDEX "org_members_user_id_key" ON "org_members"("user_id");

-- CreateIndex
CREATE INDEX "org_members_org_id_idx" ON "org_members"("org_id");

-- CreateIndex
CREATE UNIQUE INDEX "org_members_org_id_user_id_key" ON "org_members"("org_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "org_invites_token_hash_key" ON "org_invites"("token_hash");

-- CreateIndex
CREATE INDEX "org_invites_org_id_idx" ON "org_invites"("org_id");

-- CreateIndex
CREATE INDEX "org_invites_email_idx" ON "org_invites"("email");

-- CreateIndex
CREATE INDEX "org_invites_invited_by_idx" ON "org_invites"("invited_by");

-- CreateIndex
CREATE INDEX "funding_rounds_startup_id_idx" ON "funding_rounds"("startup_id");

-- CreateIndex
CREATE INDEX "funding_rounds_status_close_date_idx" ON "funding_rounds"("status", "close_date");

-- CreateIndex
CREATE INDEX "fund_usage_round_id_idx" ON "fund_usage"("round_id");

-- CreateIndex
CREATE INDEX "soft_commitments_round_id_idx" ON "soft_commitments"("round_id");

-- CreateIndex
CREATE INDEX "soft_commitments_investor_org_id_idx" ON "soft_commitments"("investor_org_id");

-- CreateIndex
CREATE UNIQUE INDEX "startup_profiles_org_id_key" ON "startup_profiles"("org_id");

-- CreateIndex
CREATE INDEX "startup_profiles_sector_id_idx" ON "startup_profiles"("sector_id");

-- CreateIndex
CREATE INDEX "startup_profiles_sub_sector_id_idx" ON "startup_profiles"("sub_sector_id");

-- CreateIndex
CREATE INDEX "startup_profiles_stage_id_idx" ON "startup_profiles"("stage_id");

-- CreateIndex
CREATE INDEX "startup_profiles_location_id_idx" ON "startup_profiles"("location_id");

-- CreateIndex
CREATE INDEX "startup_profiles_business_type_idx" ON "startup_profiles"("business_type");

-- CreateIndex
CREATE INDEX "startup_profiles_founded_year_idx" ON "startup_profiles"("founded_year");

-- CreateIndex
CREATE INDEX "founders_startup_id_idx" ON "founders"("startup_id");

-- CreateIndex
CREATE INDEX "founders_user_id_idx" ON "founders"("user_id");

-- CreateIndex
CREATE INDEX "startup_ip_startup_id_idx" ON "startup_ip"("startup_id");

-- CreateIndex
CREATE UNIQUE INDEX "metric_snapshots_startup_id_month_key" ON "metric_snapshots"("startup_id", "month");

-- CreateIndex
CREATE INDEX "financial_statements_startup_id_idx" ON "financial_statements"("startup_id");

-- CreateIndex
CREATE INDEX "financial_statements_file_id_idx" ON "financial_statements"("file_id");

-- CreateIndex
CREATE INDEX "prior_funding_startup_id_idx" ON "prior_funding"("startup_id");

-- CreateIndex
CREATE INDEX "achievements_startup_id_idx" ON "achievements"("startup_id");

-- CreateIndex
CREATE INDEX "achievements_proof_file_id_idx" ON "achievements"("proof_file_id");

-- CreateIndex
CREATE INDEX "startup_risks_startup_id_idx" ON "startup_risks"("startup_id");

-- CreateIndex
CREATE INDEX "profile_versions_entity_type_entity_id_idx" ON "profile_versions"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "profile_versions_changed_by_idx" ON "profile_versions"("changed_by");

-- CreateIndex
CREATE INDEX "verification_requests_org_id_idx" ON "verification_requests"("org_id");

-- CreateIndex
CREATE INDEX "verification_requests_user_id_idx" ON "verification_requests"("user_id");

-- CreateIndex
CREATE INDEX "verification_requests_reviewer_id_idx" ON "verification_requests"("reviewer_id");

-- CreateIndex
CREATE INDEX "verification_requests_status_level_idx" ON "verification_requests"("status", "level");

-- CreateIndex
CREATE INDEX "verification_proofs_request_id_idx" ON "verification_proofs"("request_id");

-- CreateIndex
CREATE INDEX "verification_proofs_doc_type_id_idx" ON "verification_proofs"("doc_type_id");

-- CreateIndex
CREATE INDEX "verification_proofs_file_id_idx" ON "verification_proofs"("file_id");

-- CreateIndex
CREATE INDEX "badges_org_id_level_idx" ON "badges"("org_id", "level");

-- CreateIndex
CREATE INDEX "badges_user_id_idx" ON "badges"("user_id");

-- CreateIndex
CREATE INDEX "badges_request_id_idx" ON "badges"("request_id");

-- CreateIndex
CREATE UNIQUE INDEX "trust_scores_org_id_key" ON "trust_scores"("org_id");

-- CreateIndex
CREATE INDEX "trust_scores_total_idx" ON "trust_scores"("total");

-- CreateIndex
CREATE UNIQUE INDEX "org_stats_org_id_key" ON "org_stats"("org_id");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "otp_codes" ADD CONSTRAINT "otp_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_resets" ADD CONSTRAINT "password_resets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "backup_codes" ADD CONSTRAINT "backup_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connection_requests" ADD CONSTRAINT "connection_requests_from_org_id_fkey" FOREIGN KEY ("from_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connection_requests" ADD CONSTRAINT "connection_requests_to_org_id_fkey" FOREIGN KEY ("to_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connection_requests" ADD CONSTRAINT "connection_requests_from_user_id_fkey" FOREIGN KEY ("from_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connection_requests" ADD CONSTRAINT "connection_requests_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "funding_rounds"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connections" ADD CONSTRAINT "connections_startup_org_id_fkey" FOREIGN KEY ("startup_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connections" ADD CONSTRAINT "connections_investor_org_id_fkey" FOREIGN KEY ("investor_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connections" ADD CONSTRAINT "connections_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "connection_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocker_user_id_fkey" FOREIGN KEY ("blocker_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocked_user_id_fkey" FOREIGN KEY ("blocked_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "threads" ADD CONSTRAINT "threads_connection_id_fkey" FOREIGN KEY ("connection_id") REFERENCES "connections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "thread_members" ADD CONSTRAINT "thread_members_thread_id_fkey" FOREIGN KEY ("thread_id") REFERENCES "threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "thread_members" ADD CONSTRAINT "thread_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_thread_id_fkey" FOREIGN KEY ("thread_id") REFERENCES "threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_attachment_file_id_fkey" FOREIGN KEY ("attachment_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "folders" ADD CONSTRAINT "folders_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "funding_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "folders" ADD CONSTRAINT "folders_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "folders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_versions" ADD CONSTRAINT "file_versions_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_versions" ADD CONSTRAINT "file_versions_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "share_grants" ADD CONSTRAINT "share_grants_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "share_grants" ADD CONSTRAINT "share_grants_investor_org_id_fkey" FOREIGN KEY ("investor_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "share_grants" ADD CONSTRAINT "share_grants_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_requests" ADD CONSTRAINT "access_requests_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "funding_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_requests" ADD CONSTRAINT "access_requests_investor_org_id_fkey" FOREIGN KEY ("investor_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_requests" ADD CONSTRAINT "access_requests_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_requests" ADD CONSTRAINT "access_requests_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nda_signatures" ADD CONSTRAINT "nda_signatures_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "funding_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nda_signatures" ADD CONSTRAINT "nda_signatures_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nda_signatures" ADD CONSTRAINT "nda_signatures_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_startup_org_id_fkey" FOREIGN KEY ("startup_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_investor_org_id_fkey" FOREIGN KEY ("investor_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "funding_rounds"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_close_proposed_by_org_id_fkey" FOREIGN KEY ("close_proposed_by_org_id") REFERENCES "organisations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deal_stage_history" ADD CONSTRAINT "deal_stage_history_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deal_stage_history" ADD CONSTRAINT "deal_stage_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deal_notes" ADD CONSTRAINT "deal_notes_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deal_notes" ADD CONSTRAINT "deal_notes_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deal_notes" ADD CONSTRAINT "deal_notes_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dd_templates" ADD CONSTRAINT "dd_templates_owner_org_id_fkey" FOREIGN KEY ("owner_org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dd_template_items" ADD CONSTRAINT "dd_template_items_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "dd_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dd_items" ADD CONSTRAINT "dd_items_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dd_items" ADD CONSTRAINT "dd_items_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investor_profiles" ADD CONSTRAINT "investor_profiles_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investor_preferences" ADD CONSTRAINT "investor_preferences_investor_id_fkey" FOREIGN KEY ("investor_id") REFERENCES "investor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_items" ADD CONSTRAINT "portfolio_items_investor_id_fkey" FOREIGN KEY ("investor_id") REFERENCES "investor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_items" ADD CONSTRAINT "portfolio_items_sector_id_fkey" FOREIGN KEY ("sector_id") REFERENCES "sectors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_items" ADD CONSTRAINT "portfolio_items_stage_at_entry_id_fkey" FOREIGN KEY ("stage_at_entry_id") REFERENCES "stages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exits" ADD CONSTRAINT "exits_investor_id_fkey" FOREIGN KEY ("investor_id") REFERENCES "investor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exits" ADD CONSTRAINT "exits_portfolio_item_id_fkey" FOREIGN KEY ("portfolio_item_id") REFERENCES "portfolio_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sectors" ADD CONSTRAINT "sectors_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "sectors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_scores" ADD CONSTRAINT "match_scores_investor_id_fkey" FOREIGN KEY ("investor_id") REFERENCES "investor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_scores" ADD CONSTRAINT "match_scores_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "funding_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_searches" ADD CONSTRAINT "saved_searches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shortlists" ADD CONSTRAINT "shortlists_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shortlists" ADD CONSTRAINT "shortlists_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shortlist_items" ADD CONSTRAINT "shortlist_items_shortlist_id_fkey" FOREIGN KEY ("shortlist_id") REFERENCES "shortlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shortlist_items" ADD CONSTRAINT "shortlist_items_target_org_id_fkey" FOREIGN KEY ("target_org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shortlist_items" ADD CONSTRAINT "shortlist_items_added_by_fkey" FOREIGN KEY ("added_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_viewer_org_id_fkey" FOREIGN KEY ("viewer_org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_viewed_org_id_fkey" FOREIGN KEY ("viewed_org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_slots" ADD CONSTRAINT "availability_slots_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_slot_id_fkey" FOREIGN KEY ("slot_id") REFERENCES "availability_slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_organizer_user_id_fkey" FOREIGN KEY ("organizer_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meeting_attendees" ADD CONSTRAINT "meeting_attendees_meeting_id_fkey" FOREIGN KEY ("meeting_id") REFERENCES "meetings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meeting_attendees" ADD CONSTRAINT "meeting_attendees_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_author_org_id_fkey" FOREIGN KEY ("author_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_target_org_id_fkey" FOREIGN KEY ("target_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_user_id_fkey" FOREIGN KEY ("reporter_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_handled_by_fkey" FOREIGN KEY ("handled_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_target_user_id_fkey" FOREIGN KEY ("target_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_target_org_id_fkey" FOREIGN KEY ("target_org_id") REFERENCES "organisations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_prefs" ADD CONSTRAINT "notification_prefs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organisations" ADD CONSTRAINT "organisations_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_members" ADD CONSTRAINT "org_members_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_members" ADD CONSTRAINT "org_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_invites" ADD CONSTRAINT "org_invites_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_invites" ADD CONSTRAINT "org_invites_invited_by_fkey" FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "funding_rounds" ADD CONSTRAINT "funding_rounds_startup_id_fkey" FOREIGN KEY ("startup_id") REFERENCES "startup_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fund_usage" ADD CONSTRAINT "fund_usage_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "funding_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "soft_commitments" ADD CONSTRAINT "soft_commitments_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "funding_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "soft_commitments" ADD CONSTRAINT "soft_commitments_investor_org_id_fkey" FOREIGN KEY ("investor_org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "startup_profiles" ADD CONSTRAINT "startup_profiles_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "startup_profiles" ADD CONSTRAINT "startup_profiles_sector_id_fkey" FOREIGN KEY ("sector_id") REFERENCES "sectors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "startup_profiles" ADD CONSTRAINT "startup_profiles_sub_sector_id_fkey" FOREIGN KEY ("sub_sector_id") REFERENCES "sectors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "startup_profiles" ADD CONSTRAINT "startup_profiles_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "startup_profiles" ADD CONSTRAINT "startup_profiles_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "founders" ADD CONSTRAINT "founders_startup_id_fkey" FOREIGN KEY ("startup_id") REFERENCES "startup_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "founders" ADD CONSTRAINT "founders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "startup_ip" ADD CONSTRAINT "startup_ip_startup_id_fkey" FOREIGN KEY ("startup_id") REFERENCES "startup_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metric_snapshots" ADD CONSTRAINT "metric_snapshots_startup_id_fkey" FOREIGN KEY ("startup_id") REFERENCES "startup_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_statements" ADD CONSTRAINT "financial_statements_startup_id_fkey" FOREIGN KEY ("startup_id") REFERENCES "startup_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_statements" ADD CONSTRAINT "financial_statements_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prior_funding" ADD CONSTRAINT "prior_funding_startup_id_fkey" FOREIGN KEY ("startup_id") REFERENCES "startup_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_startup_id_fkey" FOREIGN KEY ("startup_id") REFERENCES "startup_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_proof_file_id_fkey" FOREIGN KEY ("proof_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "startup_risks" ADD CONSTRAINT "startup_risks_startup_id_fkey" FOREIGN KEY ("startup_id") REFERENCES "startup_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_versions" ADD CONSTRAINT "profile_versions_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_proofs" ADD CONSTRAINT "verification_proofs_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "verification_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_proofs" ADD CONSTRAINT "verification_proofs_doc_type_id_fkey" FOREIGN KEY ("doc_type_id") REFERENCES "doc_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_proofs" ADD CONSTRAINT "verification_proofs_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "badges" ADD CONSTRAINT "badges_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "badges" ADD CONSTRAINT "badges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "badges" ADD CONSTRAINT "badges_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "verification_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trust_scores" ADD CONSTRAINT "trust_scores_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_stats" ADD CONSTRAINT "org_stats_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

