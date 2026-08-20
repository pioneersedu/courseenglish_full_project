# Pioneers Edu — User Journey Flows
**CourseEnglish Platform | Student · Counselor · Agent**

---

## Table of Contents

1. [Student Journey — Book a Language Course](#1-student-journey--book-a-language-course)
2. [Counselor Journey — Follow Up & Manage Students](#2-counselor-journey--follow-up--manage-students)
3. [Agent Journey — Overview](#3-agent-journey--overview)
4. [Student Journey — Referred by Agent (Link / Code)](#4-student-journey--referred-by-agent-link--code)
5. [Student Journey — Created by Agent (Managed Student)](#5-student-journey--created-by-agent-managed-student)
6. [Combined Journey — Agent Student + Counselor Follow-Up](#6-combined-journey--agent-student--counselor-follow-up)
7. [Agent Commission & Payout Journey](#7-agent-commission--payout-journey)
8. [Booking Status Reference (All Roles)](#8-booking-status-reference-all-roles)
9. [Quick Role Comparison](#9-quick-role-comparison)

---

## 1. Student Journey — Book a Language Course

### 1.1 Who is this student?
- Any visitor on **courseenglish.com**
- Can be a **guest** (no account yet), a **logged-in student**, or a **referred student** (arrived via `?ref=CODE`)

### 1.2 Step-by-step flow

| Step | Action | Where | What happens |
|------|--------|-------|--------------|
| 1 | Land on website | `courseenglish.com` | Home page loads. If URL has `?ref=CODE`, referral code is saved automatically (cookie + storage, 30 days). |
| 2 | Browse institutes | `/language-institutes` | Student sees list of language schools. Can filter by country, city, price, etc. |
| 3 | Open institute | `/language-institutes/{school-slug}` | Student sees school details, photos, courses, accommodation, pickup, extras. |
| 4 | Configure booking | Same page | Student selects: course, weeks, start date, accommodation, airport pickup, insurance/supplements, optional Pioneers add-ons. Price updates live. |
| 5 | Review request | `/language-institutes/{school-slug}/booking` | Read-only summary of all selections and total price. Referral discount shown if applicable. |
| 6 | Checkout | Mobile: `/booking/checkout` · Desktop: checkout on review page | Student enters contact details OR logs in. |
| 7 | Submit booking | System submits to backend | Booking created. Reference number issued (e.g. `LCB-20260727-000001`). |
| 8 | Confirmation | `/booking/confirmation?booked=LCB-...` | Success screen. WhatsApp follow-up message shown. Student can go to "My Bookings". |
| 9 | Wait for counselor | — | Pioneers team contacts student via WhatsApp. Booking status moves through workflow (see Section 8). |
| 10 | Payment (when ready) | `/student/bookings` | When status = **Ready for payment**, student sees bank transfer details. |
| 11 | Complete | — | After payment confirmed, booking moves to **Paid** → **Completed**. |

### 1.3 Checkout options

| Option | What student does | Result |
|--------|-------------------|--------|
| **Guest checkout** | Enters name, email, phone, password (min 8 chars) | New student account created automatically + booking linked |
| **Logged-in student** | Already signed in | Booking linked to existing account |
| **Existing email (guest)** | Tries guest checkout with registered email | System asks student to log in first |

### 1.4 After booking — what student can do

| Feature | Page | Description |
|---------|------|-------------|
| View bookings | `/student/bookings` | List of all bookings |
| Booking details | `/student/bookings/details/{reference}` | Full breakdown, dates, pricing |
| Download invoice | From bookings list | PDF invoice (EN/AR) |
| Bank payment info | Booking detail (when ready) | Bank name, IBAN, beneficiary |
| Edit profile | `/student/profile` | Name, phone, nationality |
| Wishlist / Compare | `/wishlist`, `/compare` | Save schools for later |
| Referral program | `/student/referrals` | Join program, get own referral link, earn commissions |

### 1.5 Student booking flow (visual)

```
Homepage
   ↓
Browse Institutes (/language-institutes)
   ↓
School Details — configure course, dates, accommodation
   ↓
Review Booking
   ↓
Checkout (guest OR login)
   ↓
Submit → Booking Reference (LCB-...)
   ↓
Confirmation page + WhatsApp follow-up
   ↓
Counselor updates status → Ready for Payment
   ↓
Student pays via bank transfer
   ↓
Paid → Completed
```

---

## 2. Counselor Journey — Follow Up & Manage Students

### 2.1 Who is the counselor?
- Internal Pioneers staff member
- Role: **counsellor** (backend spelling)
- Logs in at `courseenglish.com/login` → redirected to `/counselor/dashboard`
- Account created by admin (not self-registration)

### 2.2 Counselor dashboard

| Area | What counselor sees |
|------|---------------------|
| Total students | Count of students assigned to this counselor |
| Total bookings | All bookings counselor is managing |
| Pending payments | Bookings waiting for student payment |
| Pending bookings | New bookings not yet processed |
| Quick actions | Add student · New booking · View students |

### 2.3 Student lists — three tabs

| Tab | Who appears here | Counselor can |
|-----|------------------|---------------|
| **My Students** | Students personally assigned to this counselor | Full edit + create bookings + manage all their bookings |
| **Platform Students** | Students who registered themselves (organic) | View profile · Create bookings · Manage only bookings assigned to counselor |
| **Partner Sources** | Students from agents, referrals, partners | View profile · Create bookings · Filter by partner source (e.g. platform_agents) |

### 2.4 Step-by-step — counselor follow-up journey

| Step | Action | Where | What happens |
|------|--------|-------|--------------|
| 1 | Log in | `/login` | Counselor enters email + password → `/counselor/dashboard` |
| 2 | Check dashboard | `/counselor/dashboard` | See pending bookings, students, payments at a glance |
| 3 | Open students | `/counselor/students` | Browse My / Platform / Partner Sources tabs |
| 4 | Add new student (optional) | Students page → "Add student" | Creates student account + assigns to counselor. Fields: name, email, phone, DOB, country, student source. |
| 5 | Open student profile | `/counselor/students/{id}` | See student info + all bookings linked to this student |
| 6 | Create booking for student | "Add booking" button | Redirects to `/language-institutes?student_user_id=X` — counselor books on behalf of student |
| 7 | Student completes catalog | Language institutes flow | Counselor selects school, course, dates, accommodation (same as student flow) |
| 8 | Checkout as counselor | Booking checkout | Counselor selects which student the booking is for |
| 9 | Booking created | System | Booking saved with `assigned_to = counselor`, `source = staff_panel`, status = **Pending** |
| 10 | Manage booking | `/counselor/bookings/{type}/{id}` | View full details, pricing, school copy |
| 11 | Contact student | WhatsApp / phone / email | Confirm details with student |
| 12 | Update status → Confirmed with student | Booking detail page | Status moves forward in workflow |
| 13 | Contact school | — | Confirm placement with language school |
| 14 | Update status → Confirmed with school | Booking detail page | School confirmed |
| 15 | Update status → Ready for payment | Booking detail page | Student sees bank details in their account |
| 16 | Student pays | — | Counselor records payment |
| 17 | Update status → Paid | Booking detail page | Enter payment method + reference |
| 18 | Update status → Completed | Booking detail page | Booking finished |

### 2.5 Counselor booking management features

| Feature | Description |
|---------|-------------|
| Status updates | Counselor can move booking to any valid status (full workflow control) |
| PDF invoices | Download student copy (EN/AR), school copy (EN/AR), no-discount version |
| Payment events | Full audit trail of every status change + payment note |
| Booking list | Filter by status, type (language/online), search by reference or student name |

### 2.6 Counselor follow-up flow (visual)

```
Login → Counselor Dashboard
   ↓
Students tab (My / Platform / Partner Sources)
   ↓
Select student OR add new student
   ↓
View student profile + existing bookings
   ↓
Create new booking → Language Institutes catalog
   ↓
Configure & submit booking (assigned to counselor)
   ↓
Manage booking → Update statuses step by step
   ↓
Pending → Confirmed with Student → Confirmed with School
   ↓
Ready for Payment → Student pays
   ↓
Paid → Completed
```

---

## 3. Agent Journey — Overview

### 3.1 Who is the agent?
- External partner who refers or manages students
- Role: **lg_agent**
- Account created by **admin** in backend panel
- Logs in at `courseenglish.com/login` → redirected to `/agent/dashboard`

### 3.2 Agent portal sections

| Section | Page | Purpose |
|---------|------|---------|
| Dashboard | `/agent/dashboard` | Overview: students, bookings, commissions, balance |
| Students | `/agent/students` | Two tabs: **My Students** (managed) + **Referrals** (link signups) |
| Bookings | `/agent/bookings` | All bookings agent can see |
| Commissions | `/agent/commissions` | Commission history + wallet balance |
| Payouts | `/agent/payouts` | Request withdrawal of earned commissions |
| Referrals | `/agent/referrals` | Referral link, stats, custom code request |
| Profile | `/agent/profile` | Personal info + **bank details** (required for payouts) |

### 3.3 Agent — two ways to bring students

| Method | How it works | Agent sees student details? | Agent can book for student? |
|--------|--------------|----------------------------|----------------------------|
| **Referral link / code** | Agent shares `courseenglish.com/?ref=AGENTCODE` | Name + booking count only (no email/phone) | No (student books themselves) |
| **Managed student** | Agent creates student in portal | Full details (name, email, phone, DOB) | Yes — agent books on student's behalf |

### 3.4 Agent onboarding flow

```
Admin creates agent account (backend)
   ↓
Agent receives login credentials
   ↓
Agent logs in → /agent/dashboard
   ↓
Agent completes profile + adds bank details
   ↓
Agent is ready to:
   • Share referral link
   • Create managed students
   • Book courses for managed students
   • Track commissions & request payouts
```

---

## 4. Student Journey — Referred by Agent (Link / Code)

### 4.1 How referral works

| Step | What happens |
|------|--------------|
| 1 | Agent shares link: `courseenglish.com/?ref=AGENTCODE` |
| 2 | Student clicks link and lands on website |
| 3 | System saves referral code (cookie, 30 days) |
| 4 | System records click (analytics) |
| 5 | Student browses normally — `?ref=` stays in URL while browsing |
| 6 | Student registers OR books as guest — referral is attached to their account |
| 7 | Student gets **referral discount** on booking (if program active) |
| 8 | Agent earns **commission** on that booking |

### 4.2 Referred student — booking journey

| Step | Action | Notes |
|------|--------|-------|
| 1 | Click agent's referral link | `?ref=AGENTCODE` captured |
| 2 | Browse institutes | Same as normal student (Section 1) |
| 3 | Configure & review booking | Discount % shown in price summary |
| 4 | Checkout | Guest or login — referral already attached |
| 5 | Submit booking | `referral_code` sent with booking |
| 6 | Confirmation | Booking reference issued, status = **Pending** |
| 7 | Counselor follows up | Student appears in counselor **Partner Sources** tab |
| 8 | Counselor manages booking | Full status workflow (Section 2) |
| 9 | Student pays when ready | Bank details shown in student account |
| 10 | Booking completed | Agent commission credited to wallet |

### 4.3 What the referred student sees vs. what agent sees

| Data | Student sees | Agent sees |
|------|-------------|------------|
| Booking reference | ✅ | ✅ |
| School / course / dates | ✅ | ✅ (summary only) |
| Total amount | ✅ | ✅ |
| Status | ✅ (in account) | ✅ (pending / confirmed / paid) |
| Student email / phone | ✅ (own data) | ❌ Hidden |
| PDF invoices | ✅ | ❌ Not available |
| Payment details | ✅ (when ready) | ❌ |

### 4.4 Referred student flow (visual)

```
Agent shares: courseenglish.com/?ref=AGENTCODE
   ↓
Student clicks → code saved (30 days)
   ↓
Student browses & configures booking
   ↓
Referral discount applied to price
   ↓
Student submits booking (guest or login)
   ↓
Booking created → status: Pending
   ↓
Counselor sees student in "Partner Sources" tab
   ↓
Counselor manages booking through full workflow
   ↓
Student pays → Booking: Paid → Completed
   ↓
Agent commission credited to wallet (GBP)
```

---

## 5. Student Journey — Created by Agent (Managed Student)

### 5.1 How agent creates a student

| Step | Action | Where | What happens |
|------|--------|-------|--------------|
| 1 | Agent logs in | `/agent/dashboard` | — |
| 2 | Go to Students | `/agent/students` → **My Students** tab | — |
| 3 | Click "Add new student" | Modal form | — |
| 4 | Fill student details | Form | Name, email, phone, date of birth, country |
| 5 | Submit | System | New student account created (random password). Linked to agent in `agent_students` table. |
| 6 | Student appears in list | My Students tab | Agent sees full student details |

### 5.2 Agent books course for managed student

| Step | Action | Where | What happens |
|------|--------|-------|--------------|
| 1 | Agent opens student | `/agent/students/{id}` | Full student profile + past bookings |
| 2 | Click "Add booking" | — | Redirects to `/language-institutes?agent_student_id=X&student_user_id=Y` |
| 3 | Browse & configure | Language institutes flow | Agent selects school, course, dates, accommodation |
| 4 | Checkout | Booking page | Student pre-selected. Agent submits on behalf of student. |
| 5 | Booking created | System | `booked_by_agent_id` set. Status = **Pending**. Commission calculated. |
| 6 | Agent views booking | `/agent/bookings/{type}/{id}` | Full access: contact details, PDFs, status, amount |
| 7 | Counselor takes over | Counselor panel | Booking appears in counselor workflow |
| 8 | Counselor updates status | Full workflow (Section 2) | Agent cannot change status |
| 9 | Student pays | Student account OR counselor records | When status = Ready for payment |
| 10 | Commission credited | Agent wallet | When booking = Paid or Completed |

### 5.3 Managed student — what each role sees

| Data | Student (when they log in) | Agent | Counselor |
|------|---------------------------|-------|-----------|
| Booking details | ✅ Full | ✅ Full + PDFs | ✅ Full + status control |
| Contact info | ✅ Own | ✅ Full | ✅ Full |
| Can change status | ❌ | ❌ | ✅ |
| Commission info | ❌ | ✅ | ❌ |

### 5.4 Managed student flow (visual)

```
Agent creates student in portal
   ↓
Student account created (agent_students link)
   ↓
Agent clicks "Add booking for this student"
   ↓
Agent browses Language Institutes catalog
   ↓
Agent configures course + accommodation + dates
   ↓
Agent submits booking (on behalf of student)
   ↓
Booking created → assigned to counselor workflow
   ↓
Counselor follows up with student
   ↓
Status: Pending → Confirmed → Ready for Payment
   ↓
Student pays → Paid → Completed
   ↓
Agent commission added to wallet
```

---

## 6. Combined Journey — Agent Student + Counselor Follow-Up

This section shows how **agent**, **student**, and **counselor** interact on the same booking.

### 6.1 Scenario A — Agent referred student (link signup)

| Stage | Agent | Student | Counselor |
|-------|-------|---------|-----------|
| **Acquisition** | Shares `?ref=CODE` link | Clicks link, browses site | — |
| **Registration** | Sees +1 signup in referral stats | Registers or books as guest | — |
| **Booking** | Sees new booking (summary) | Submits booking, gets confirmation | Sees booking in **Partner Sources** tab |
| **Follow-up** | Waits, monitors status | Contacted via WhatsApp by Pioneers team | Contacts student, confirms details |
| **School confirmation** | — | — | Confirms with school, updates status |
| **Payment** | — | Sees bank details, pays | Records payment, marks as Paid |
| **Completion** | Commission credited to wallet | Booking marked Completed in account | Marks booking Completed |
| **Payout** | Requests payout from wallet | — | — |

### 6.2 Scenario B — Agent managed student (agent-created)

| Stage | Agent | Student | Counselor |
|-------|-------|---------|-----------|
| **Acquisition** | Creates student in portal | Receives account (may set password later) | — |
| **Booking** | Books course on behalf of student | May or may not be involved yet | Sees booking assigned to workflow |
| **Follow-up** | Monitors booking status + PDFs | Contacted by Pioneers team | Full management: status, invoices, payment |
| **Payment** | — | Pays via bank transfer (or counselor records) | Updates to Paid |
| **Completion** | Commission credited | Booking Completed | Marks Completed |
| **Payout** | Requests payout | — | — |

### 6.3 How counselor finds agent students

| Student type | Where counselor finds them | How identified |
|-------------|---------------------------|----------------|
| Referred by agent link | **Partner Sources** tab | Source = `platform_agents` |
| Created by agent | **Partner Sources** tab | Source = `platform_agents` |
| Counselor's own student | **My Students** tab | Direct assignment |
| Organic signup | **Platform Students** tab | Self-registered, no partner |

### 6.4 Combined flow diagram

```
                    ┌─────────────────┐
                    │      AGENT      │
                    │    (Partner)    │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │                             │
     Referral Link                    Create Student
     ?ref=AGENTCODE                   in Agent Portal
              │                             │
              ▼                             ▼
     ┌────────────────┐           ┌────────────────┐
     │    STUDENT     │           │    STUDENT     │
     │  (self-book)   │           │ (agent-books)  │
     └───────┬────────┘           └───────┬────────┘
             │                            │
             └──────────┬─────────────────┘
                        │
                        ▼
              ┌─────────────────-┐
              │  BOOKING CREATED │
              │  Status: Pending │
              └────────┬───────-─┘
                       │
                       ▼
              ┌─────────────────┐
              │   COUNSELOR     │
              │  Follow-up &    │
              │  Status Updates │
              └────────┬────────┘
                       │
         ┌─────────────┼─────────────┐
         │             │             │
    Confirmed      Ready for      Paid →
    with Student   Payment       Completed
         │             │             │
         ▼             ▼             ▼
    ┌─────────┐  ┌──────────┐  ┌──────────┐
    │ STUDENT │  │ STUDENT  │  │  AGENT   │
    │ notified│  │ pays via │  │commission│
    │         │  │ bank     │  │ credited │
    └─────────┘  └──────────┘  └──────────┘
```

---

## 7. Agent Commission & Payout Journey

### 7.1 When does agent earn commission?

| Trigger | Commission calculated? | Credited to wallet? |
|---------|---------------------|---------------------|
| Booking submitted (Pending) | ✅ Record created | ❌ Not yet — status = pending |
| Booking confirmed with student | ✅ Exists | ❌ Not yet |
| Booking ready for payment | ✅ Exists | ❌ Not yet |
| Booking **Paid** | ✅ Exists | ✅ **Yes — wallet credited (GBP)** |
| Booking **Completed** | ✅ Exists | ✅ **Yes — wallet credited (GBP)** |
| Booking cancelled / rejected | ❌ Excluded | ❌ No commission |

### 7.2 Commission calculation

| Student type | Discount applied? | Commission base |
|-------------|-------------------|-----------------|
| **Referred student** (link signup) | Yes — referral discount % | Subtotal minus discount |
| **Managed student** (agent-created) | No discount | Full subtotal |

**Default rates (configurable per agent):**
- Commission: 5%
- Referral discount for student: 5%
- Currency: **GBP** (converted from booking currency)

### 7.3 Commission statuses (what agent sees)

| UI Status | Meaning |
|-----------|---------|
| **Pending** | Booking not yet paid — commission recorded but not in wallet |
| **Confirmed** | Booking paid/completed — commission in wallet, available for payout |
| **Paid** | Commission included in a completed payout |

### 7.4 Agent wallet

| Field | Description |
|-------|-------------|
| Total commission earned | Lifetime earnings from all paid/completed bookings |
| Commission balance | Available amount for payout (earned minus already paid out) |
| Currency | GBP |

### 7.5 Payout journey — step by step

| Step | Who | Action | Result |
|------|-----|--------|--------|
| 1 | Agent | Completes profile + adds bank details | `/agent/profile` |
| 2 | Agent | Earns commissions from paid bookings | Balance increases in wallet |
| 3 | Agent | Goes to Payouts page | `/agent/payouts` |
| 4 | Agent | Requests payout (full balance or partial) | Payout request created, status = **Pending** |
| 5 | Admin | Reviews payout request | Backend admin panel |
| 6 | Admin | Approves payout | Status = **Approved** |
| 7 | Admin | Transfers money + marks as Paid | Status = **Paid** |
| 8 | System | Deducts from agent wallet | Commission balance reduced |
| 9 | System | Marks related commissions as paid | Agent sees "Paid" in commission history |

### 7.6 Payout requirements

| Requirement | Details |
|-------------|---------|
| Minimum balance | Must have commission balance > 0 |
| Bank details | Must be filled in agent profile |
| No duplicate request | Cannot have another pending/approved payout open |
| Currency | Payouts in **GBP** |

### 7.7 Payout statuses

| Status | Meaning |
|--------|---------|
| **Pending** | Agent submitted, waiting for admin review |
| **Approved** | Admin approved, payment being processed |
| **Paid** | Money transferred, wallet deducted |
| **Rejected** | Admin rejected the request |
| **Cancelled** | Request cancelled |

### 7.8 Commission & payout flow (visual)

```
Student booking submitted
   ↓
Commission record created (status: pending in UI)
   ↓
Counselor moves booking → Paid
   ↓
Commission credited to agent wallet (GBP)
   ↓
Agent views balance on /agent/commissions
   ↓
Agent requests payout on /agent/payouts
   ↓
Admin reviews → Approves → Pays
   ↓
Wallet balance reduced
Commission marked as "Paid"
```

---

## 8. Booking Status Reference (All Roles)

### 8.1 Full status workflow

```
Pending
   ↓
Confirmed with Student
   ↓
Confirmed with School
   ↓
Ready for Payment
   ↓
Paid
   ↓
Completed

(At any point before Paid: can move to Rejected or Cancelled)
```

### 8.2 Status meanings

| Status | What it means | Who updates | Student sees | Agent commission |
|--------|---------------|-------------|-------------|-----------------|
| **Pending** | New booking, not yet processed | System (on submit) | Booking in list | Recorded, not paid |
| **Confirmed with Student** | Pioneers confirmed details with student | Counselor | — | Not in wallet yet |
| **Confirmed with School** | School confirmed the placement | Counselor | — | Not in wallet yet |
| **Ready for Payment** | Student can pay now | Counselor | Bank details shown | Not in wallet yet |
| **Paid** | Payment received | Counselor | Payment confirmed | ✅ Wallet credited |
| **Completed** | Everything finished | Counselor | Booking complete | ✅ Wallet credited |
| **Rejected** | Booking declined | Counselor | — | ❌ No commission |
| **Cancelled** | Booking cancelled | Counselor | — | ❌ No commission |

### 8.3 Who can update booking status?

| Role | Can update status? | Notes |
|------|-------------------|-------|
| **Student** | ❌ No | Views status only |
| **Agent** | ❌ No | Views status only (summary or full depending on student type) |
| **Counselor** | ✅ Yes | Full control — can jump to any valid status |
| **Admin** | ✅ Yes | Backend admin panel |

---

## 9. Quick Role Comparison

### 9.1 What each role can do

| Action | Student | Agent | Counselor | Admin |
|--------|---------|-------|-----------|-------|
| Browse institutes | ✅ | ✅ | ✅ | ✅ |
| Book a course (self) | ✅ | ❌ | ❌ | — |
| Book for a student | ❌ | ✅ (managed only) | ✅ | — |
| Create student account | ❌ (self-register) | ✅ (managed) | ✅ (assigned) | ✅ |
| View booking details | ✅ (own) | ✅ (linked) | ✅ (assigned) | ✅ (all) |
| Update booking status | ❌ | ❌ | ✅ | ✅ |
| Download PDF invoices | ✅ (own) | ✅ (managed) | ✅ | ✅ |
| Earn commission | ✅ (referral program) | ✅ | ❌ | — |
| Request payout | ✅ (referral) | ✅ | ❌ | — |
| Approve payout | ❌ | ❌ | ❌ | ✅ |
| Share referral link | ✅ (if joined program) | ✅ | ❌ | — |
| Manage all students | ❌ | ✅ (own students) | ✅ (assigned + platform) | ✅ |

### 9.2 Student sources — how students enter the system

| Source | How created | Visible to counselor in | Linked to agent? |
|--------|-------------|------------------------|-----------------|
| **Organic** | Student self-registers on website | Platform Students tab | No |
| **Agent referral link** | Student clicks `?ref=CODE` and registers/books | Partner Sources tab | Yes — via referral_attributions |
| **Agent managed** | Agent creates in portal | Partner Sources tab | Yes — via agent_students |
| **Counselor created** | Counselor adds in panel | My Students tab | No |
| **Admin created** | Admin creates in backend | Depends on assignment | Optional |

### 9.3 Key URLs reference

| Role | Login redirect | Main pages |
|------|---------------|------------|
| **Student** | `/student/dashboard` | `/student/bookings`, `/student/profile`, `/student/referrals` |
| **Agent** | `/agent/dashboard` | `/agent/students`, `/agent/bookings`, `/agent/commissions`, `/agent/payouts`, `/agent/referrals` |
| **Counselor** | `/counselor/dashboard` | `/counselor/students`, `/counselor/bookings` |
| **Public booking** | — | `/language-institutes`, `/booking/confirmation` |

---

## Appendix — Booking Reference Formats

| Type | Format | Example |
|------|--------|---------|
| Language course | `LCB-YYYYMMDD-NNNNNN` | `LCB-20260727-000001` |
| Online course | `OC` + 8 characters | `OC1A2B3C4D` |

---

## Appendix — Referral Link Format

```
https://courseenglish.com/?ref={AGENT_REFERRAL_CODE}
```

- Code saved for 30 days (cookie + storage)
- Discount applied automatically at checkout
- Commission earned by agent when booking is paid

---

*Document generated from Pioneers Edu platform codebase.*
*Platforms: courseenglish.com (frontend) · system.courseenglish.com (backend)*
