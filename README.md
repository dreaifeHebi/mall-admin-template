English | [中文](README.cn.md)

# Mall Admin Template

A Vue 3 + Vite + TypeScript + Element Plus admin console for Mall Template: products, orders, refunds, members and settings.

**Live demo:** https://admin-mall.dreaifehebi.com (read-only account `demo_viewer` / `123456`)

## Part of the Mall Template

Mall Template is split into four repositories that deploy together as a complete small store:

| Repository | Role |
| --- | --- |
| [mall-template-docs](https://github.com/dreaifeHebi/mall-template-docs) | Entry point: architecture overview and a Docker Compose setup for the whole stack |
| [mall-backend-template](https://github.com/dreaifeHebi/mall-backend-template) | Spring Boot backend: admin API (`mall-admin`) and storefront API (`mall-portal`) |
| **mall-admin-template** (this repo) | Admin console, talks to `mall-admin` |
| [mall-user-template](https://github.com/dreaifeHebi/mall-user-template) | Storefront, talks to `mall-portal` |

To run everything together, start from [mall-template-docs](https://github.com/dreaifeHebi/mall-template-docs).

## Features

- Sign-in and permissions: JWT login, route guards, menus and API resources assigned by role
- Products: filtered list and export, create and edit, publish and unpublish, new and recommended flags, SKU stock
- Brands and categories: brand logo and banner uploads, brand story; two-level categories, category icons, linked filter attributes
- Orders: status and date filters, export, details, receiver and fee edits, payment confirmation, delivery, notes, close and delete
- Refunds: filtered refund list, approve or reject, process refunds
- Members and admins: storefront member profiles, email verification, freezing; admin users and role assignment
- Operations and system: home banners, role permissions, email templates, system settings
- Read-only demo mode: the `demo_viewer` account can only browse the catalog, banners, settings and email templates; pages with customer data are hidden, and write requests are blocked in the request layer
- English UI by default, with an `EN / 中文` switch in the top bar

## Tech Stack

- Vue 3, Vue Router 4, Pinia
- Element Plus (components imported on demand)
- Vite 6, TypeScript, vue-tsc
- Axios
- Production image: built with Node 20, served as static files by Nginx 1.27

## Quick Start

You need Node.js 20 or newer, and the `mall-admin` backend running (it listens on `http://localhost:8080` by default; see [mall-backend-template](https://github.com/dreaifeHebi/mall-backend-template)).

```bash
npm install
```

Copy the example settings so the dev server forwards `/api` requests to the backend (`.env.example` sets `VITE_BASE_API=/api` and `VITE_PROXY_TARGET=http://localhost:8080`):

```bash
cp .env.example .env.local
```

Start the dev server:

```bash
npm run dev
```

Open `http://localhost:8090` and sign in with one of these accounts:

| Account | Password | Notes |
| --- | --- | --- |
| `admin` | `123456` | Super admin |
| `demo_viewer` | `123456` | Read-only demo account; the login page can fill it in with one click |

Both accounts are created by the backend's database initializer. Change the `admin` password before deploying publicly.

Other commands:

```bash
npm run typecheck   # type check
npm run build       # type check and build into dist/
npm run preview     # preview the build locally (port 8090)
```

## Configuration

| Variable | Purpose |
| --- | --- |
| `VITE_BASE_API` | Prefix the browser uses for admin API requests; `/api` when unset |
| `VITE_PROXY_TARGET` | Dev server only: `/api` requests are forwarded here with the prefix removed |

- **Docker image**: the [`Dockerfile`](./Dockerfile) builds with `VITE_BASE_API=/api` by default, and [`deployment/nginx.conf`](./deployment/nginx.conf) forwards `/api/` and `/uploads/` to `mall-admin:8080`. The full stack is set up in [mall-template-docs](https://github.com/dreaifeHebi/mall-template-docs).
- **Frontend and backend on different hosts**: set `VITE_BASE_API` at build time to the full admin API address, for example `VITE_BASE_API=https://api.example.com/api npm run build`.
- **Image uploads**: [`src/components/ImageUpload.vue`](./src/components/ImageUpload.vue) uploads to `${VITE_BASE_API}/minio/upload`. The path name comes from the upstream API; the backend stores files on the local disk, so MinIO is not needed. To use S3, R2 or OSS instead, add a storage implementation in the backend.
- **GitHub Actions**: [`build-and-sync-s3.yml`](./.github/workflows/build-and-sync-s3.yml) runs only when triggered manually and only builds by default. Set the `deploy` input to `true` after configuring the secret `AWS_ROLE_ARN` and the variables `ADMIN_BASE_API`, `ADMIN_S3_BUCKET` and `AWS_REGION`, and it syncs the build to an Amazon S3 bucket.

## Known Limitations

- The read-only demo account is restricted in the UI and the request layer, and the backend grants it read-only resources only. It is still a public account, so keep real data out of demo environments.
- Refund review only handles refund records; refunds to the original payment method need a payment provider integrated and configured in the backend.
- Member levels and points are removed from the UI; their database tables remain only for compatibility with the backend model.

## Development Notes

How the upstream Vue 2 admin was ported to this version is recorded in [docs/migration-notes.md](./docs/migration-notes.md) (in Chinese).

## License

Licensed under the [Apache License 2.0](./LICENSE).

Derived from [macrozheng/mall](https://github.com/macrozheng/mall) and its admin frontend [macrozheng/mall-admin-web](https://github.com/macrozheng/mall-admin-web) (both Apache-2.0). Thanks to the original authors.
