

# WhatsApp CRM Dashboard for Travel Agency

## Overview
A modern WhatsApp-style CRM inbox with AI + human chat management, built with React + Supabase. Clean SaaS UI with green accents.

## Authentication
- Login/signup pages using Supabase Auth (email/password)
- Protected routes — only authenticated users access the dashboard
- User profiles table with roles (admin/agent) stored in a separate `user_roles` table for security
- Auto-create profile on signup via database trigger

## Database Structure (Supabase)

**profiles** — id (uuid, FK to auth.users), name, email

**user_roles** — id, user_id (FK to auth.users), role (enum: admin/agent)

**conversations** — id, phone, name, last_message, last_message_time, mode (ai/human), assigned_agent (nullable FK to profiles), status (open/closed), tags (array: hot_lead, follow_up)

**messages** — id, conversation_id (FK), sender (user/ai/agent), message (text), timestamp

RLS policies ensuring only authenticated users can read/write, scoped appropriately.

## Dashboard Layout
- **Split-screen**: conversation list (left ~30%) + chat window (right ~70%)
- Sidebar with app branding, nav links, and user info
- Header with sidebar trigger and current view title

## Left Panel — Conversation List
- Each item shows: name/phone, last message preview (truncated), timestamp, AI/Human badge (green/orange)
- Search bar filtering by name or phone
- Filter tabs: All / AI / Human / Unassigned
- Active conversation highlighted
- Real-time updates via Supabase subscriptions

## Right Panel — Chat Window
- **Top bar**: Contact name/phone, current mode indicator (green "AI Active" / orange "Human Active"), "Take Over" and "Return to AI" buttons, agent assignment dropdown
- **Message area**: WhatsApp-style bubbles — user messages left-aligned, AI/agent messages right-aligned. Each shows text + timestamp. Auto-scroll to latest.
- **Mock typing indicator** at bottom when AI mode is active
- **Input area**: Text input + send button. Sends message as "agent", updates conversation's last_message

## Human Takeover System
- "Take Over" button sets conversation mode to "human" and assigns current user as agent
- "Return to AI" button sets mode back to "ai"
- Mode displayed with colored indicator

## Agent Assignment
- Dropdown in chat header listing all agents (from profiles/roles)
- Select to assign/reassign agent to conversation

## Status & Tags
- Tag chips on conversations: "Hot Lead" (red), "Follow-up" (yellow)
- Ability to add/remove tags from chat header
- Color-coded indicators in conversation list

## Real-Time
- Supabase realtime subscriptions on `messages` and `conversations` tables
- New messages appear instantly in chat
- Conversation list re-sorts on new activity

## Design
- Clean, minimal SaaS aesthetic (Intercom/Chatwoot inspired)
- Neutral base colors with WhatsApp green accents
- Soft shadows, rounded corners, smooth transitions
- Desktop-first responsive layout
- Custom CSS variables for the green accent theme

