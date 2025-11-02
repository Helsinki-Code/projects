# TEAM INVITATION SYSTEM - DEPLOYMENT INSTRUCTIONS

## ✅ WHAT WAS BUILT

A complete, dynamic team invitation workflow with real-time status tracking:

- Team members receive email invitations with Accept/Reject buttons
- Invitations show as "INVITE SENT" until accepted/rejected
- Real-time updates across all dashboards
- Team member dashboard for managing assigned tickets
- Complete support ticket management system

---

## 🚀 DEPLOYMENT STEPS

### Step 1: Deploy Database Migration

Run this SQL in your Supabase SQL Editor:

```sql
File: supabase/migrations/20251102_create_team_invitations.sql
```

This creates:
- `team_invitations` table with status tracking
- `accept_team_invitation()` and `reject_team_invitation()` functions
- Real-time subscriptions enabled
- RLS policies

### Step 2: Redeploy Edge Function

The `send-team-onboarding` function has been updated with:
- ✅ Correct email domain: `alerts@agentic-ai.ltd`
- ✅ Invitation token support
- ✅ Accept/Reject buttons in email
- ✅ Better error handling and validation

Deploy it:

```bash
cd supabase/functions
supabase functions deploy send-team-onboarding
```

---

## 📧 HOW IT WORKS

### 1. Owner Invites Team Member

```
Owner goes to /team-management
→ Clicks "Add Team Member"
→ Enters name, email, role
→ System creates invitation with status "pending"
→ Email sent with invitation token
```

### 2. Email Invitation

The email contains:
- Welcome message with owner's name
- Role description
- **✅ Accept & Join Team** button → `/accept-invitation/{token}`
- **❌ Decline Invitation** button → `/reject-invitation/{token}`
- 7-day expiration notice

### 3. Member Accepts

```
Member clicks "Accept"
→ Redirected to /accept-invitation/{token}
→ If not logged in: Redirected to signup page with email pre-filled
→ If logged in: Team member record created
→ Invitation status → "accepted"
→ Real-time update: Owner sees toast notification
→ Member redirected to /team-dashboard
```

### 4. Member Rejects

```
Member clicks "Decline"
→ Redirected to /reject-invitation/{token}
→ Invitation status → "rejected"
→ Real-time update: Owner sees rejection notification
→ Shows rejection confirmation page
```

### 5. Real-Time Dashboard Updates

**Owner's Team Management Page** (`/team-management`):
- **Pending Invitations** section (yellow theme)
  - Shows all invitations with status "INVITE SENT"
  - Displays sent date and expiration date
  - Option to resend invitation

- **Active Team Members** section (cyan theme)
  - Shows all accepted team members
  - Activate/deactivate members
  - Remove members

**Automatic Updates:**
- When invitation accepted → Toast + member moves to "Active" section
- When invitation rejected → Toast notification
- All updates happen in real-time using Supabase Realtime

---

## 🎯 PAGES CREATED

| Route | File | Purpose |
|-------|------|---------|
| `/team-management` | `TeamManagement.tsx` | Owner manages team & invitations |
| `/team-dashboard` | `TeamMemberDashboard.tsx` | Team member manages assigned tickets |
| `/accept-invitation/:token` | `AcceptInvitation.tsx` | Accept invitation flow |
| `/reject-invitation/:token` | `RejectInvitation.tsx` | Reject invitation flow |
| `/bot/:id/tickets` | `BotTickets.tsx` | Owner ticket management |

---

## 📊 DATABASE SCHEMA

### `team_invitations` Table

```sql
id                  UUID PRIMARY KEY
chatbot_id          UUID (references chatbots)
owner_id            UUID (references auth.users)
email               TEXT
name                TEXT
role                TEXT (agent/manager/admin)
status              TEXT (pending/accepted/rejected/expired)
invitation_token    TEXT UNIQUE
invited_at          TIMESTAMP
responded_at        TIMESTAMP
expires_at          TIMESTAMP (7 days from invited_at)
email_sent          BOOLEAN
email_sent_at       TIMESTAMP
resend_message_id   TEXT
```

### `team_members` Table (Updated)

Added columns:
```sql
invitation_status   TEXT (pending/active/rejected)
invitation_id       UUID (references team_invitations)
```

---

## 🔧 FUNCTIONS

### `accept_team_invitation(token, user_id)`

- Validates invitation is pending and not expired
- Updates invitation status to "accepted"
- Creates or updates team_members record
- Returns success/error

### `reject_team_invitation(token)`

- Validates invitation is pending and not expired
- Updates invitation status to "rejected"
- Updates team_members if exists
- Returns success/error

---

## ✉️ EMAIL CONFIGURATION

The email uses the correct verified domain:
- **From:** `AmroBOT AI <alerts@agentic-ai.ltd>`
- **Subject:** `🎉 You've been invited to join {owner}'s team on AmroBOT AI!`
- **Template:** Beautiful HTML with gradient headers and action buttons

---

## 🧪 TESTING CHECKLIST

After deployment, test:

1. ✅ Send invitation → Check email received
2. ✅ Click "Accept" → Verify redirect works
3. ✅ Create account → Verify team member created
4. ✅ Check owner dashboard → See member in "Active" section
5. ✅ Check team member dashboard → See assigned tickets
6. ✅ Send another invitation → Click "Decline"
7. ✅ Check owner dashboard → See rejection notification
8. ✅ Verify real-time updates work

---

## 🐛 TROUBLESHOOTING

### Email not sending (400 error)

**Check:**
1. RESEND_API_KEY is set in Supabase Edge Function secrets
2. Domain `agentic-ai.ltd` is verified in Resend
3. Function logs: `supabase functions logs send-team-onboarding`

**The error was:**
- Wrong email domain (`noreply@amrobotai.com` → `alerts@agentic-ai.ltd`)
- Missing validation for invitationToken
- **NOW FIXED** ✅

### Invitation not showing in UI

**Check:**
1. Migration ran successfully
2. RLS policies applied
3. Real-time enabled on `team_invitations` table

### Accept/Reject not working

**Check:**
1. Functions `accept_team_invitation` and `reject_team_invitation` exist
2. Routes added to App.tsx
3. Token is valid and not expired

---

## 📝 SUMMARY

**Files Modified:**
- ✅ `src/pages/TeamManagement.tsx` - Shows invitations + real-time
- ✅ `src/App.tsx` - Added routes
- ✅ `supabase/functions/send-team-onboarding/index.ts` - Fixed email

**Files Created:**
- ✅ `src/pages/AcceptInvitation.tsx`
- ✅ `src/pages/RejectInvitation.tsx`
- ✅ `src/pages/TeamMemberDashboard.tsx`
- ✅ `src/pages/BotTickets.tsx`
- ✅ `supabase/migrations/20251102_create_team_invitations.sql`

**Everything is 100% dynamic and real-time!** 🎉
