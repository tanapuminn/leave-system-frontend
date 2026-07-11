# School Leave System Frontend

Next.js frontend for the school leave management system. Users can submit leave requests, approvers can review pending requests, and admins can manage users, holidays, permissions, and approval chains.

## Features

- Supabase session-based login and route protection.
- Dashboard with leave quota cards and leave request history.
- Leave request form with full-day and half-day leave, holiday-aware day preview, and quota warnings.
- Pending approval list for roles with permission.
- Approval detail page with approve/reject actions.
- Approval history page for users who have approval history permission.
- Admin screens for users, quotas, holidays, approval chains, and dynamic role permissions.
- LINE Login connection button on the dashboard to link the logged-in account to LINE notifications.
- LINE callback page at `/line/callback` that completes account linking through the backend.

## Environment Variables

Create `frontend/.env.local` from `.env.example` and set:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
NEXT_PUBLIC_LINE_LOGIN_CHANNEL_ID=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

For LINE Developers, set the LINE Login callback URL to:

```text
http://localhost:3000/line/callback
```

Use the deployed frontend URL instead of localhost in production.

## Development

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

## Validation

```bash
npm run build
npm run lint
```
