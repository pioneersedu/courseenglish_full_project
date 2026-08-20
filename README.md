# courseenglish_full_project

Full Course English / Pioneers monorepo.

## Contents

| Path | Description |
|------|-------------|
| `Backendupdate/` | Laravel API + admin (system.courseenglish.com) |
| `coursesat/` | Next.js frontend (courseenglish.com) |
| `University/` | University portal frontend |
| `flags/` | Country flag assets |
| `pioneersimages/` | Brand / marketing images |

## Setup notes

- Copy env examples: `Backendupdate/.env.example`, `coursesat/.env.example`
- Do **not** commit real `.env`, `.deploy.env`, or deploy passwords
- Backend: `composer install` then configure `.env`
- Frontend: `npm install` then `npm run dev` / `npm run build`

## Remotes

- Frontend live: https://courseenglish.com  
- Backend live: https://system.courseenglish.com  
