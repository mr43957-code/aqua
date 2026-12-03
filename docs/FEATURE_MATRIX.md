# Feature Matrix (Initial)

Legend: **Observed** = files/routes/components suggest presence; **Needs runtime verification** = not fully verified in this static audit.

## Public site
| Area | Status (observed) | Notes |
|------|-------------------|-------|
| Home | Observed | `app/page.tsx`, public components (Hero, sections) |
| About | Observed | `app/about/page.tsx` |
| Services (listing/detail behavior) | Observed | `app/services/*` |
| Projects | Observed | `app/projects/*` |
| Products listing/detail | Observed | `app/products/*` |
| Quote request | Observed | `app/quote/*` |
| Checkout | Observed | `app/checkout/*` — flow/payment providers **needs verification** |
| Order tracking | Observed | `app/track/*` |
| Blog/Articles | Observed | `app/blog/*`, admin articles |
| FAQ | Observed | `app/faq/*`, admin faqs |
| Contact | Observed | `app/contact/*` |
| Search | Observed | `app/search/*` |
| Privacy/Terms/Offline | Observed | Static/utility pages |

## Admin (CMS/operations)
| Area | Status (observed) | Notes |
|------|-------------------|-------|
| Auth (login) | Observed | `app/admin/login`, middleware protects admin |
| Dashboard | Observed | `app/admin/dashboard` |
| Products / Categories / Brands | Observed | `app/admin/products/*`, actions include category/brand actions in same file (per sample) |
| Projects | Observed | CRUD UI/actions present |
| Services | Observed | Present |
| Articles/Blog | Observed | Present |
| FAQs | Observed | Present |
| Partners | Observed | Present |
| Slider/Hero media | Observed | `app/admin/slider` |
| Stats | Observed | `app/admin/stats` |
| Footer/Site settings | Observed | `app/admin/footer`, `app/admin/site`, `app/admin/settings` |
| Site builder | Observed | `app/admin/site-builder` |
| Theme builder | Observed | `app/admin/theme-builder` |
| Media library | Observed | `app/admin/media` |
| Orders | Observed | `app/admin/orders` |
| Quotes | Observed | `app/admin/quotes` |
| Contacts/messages | Observed | `app/admin/contacts` |
| Testimonials | Observed | `app/admin/testimonials` |
| Live chat / Team chat | Observed | Present |
| Logs | Observed | `app/admin/logs` |
| Notifications | Observed | `app/admin/notifications` |
| Users | Observed | Folder exists — **role/permission UI depth needs verification** |
| Roles & Permissions (dedicated) | **Unclear** | No separate folder named roles/permissions observed; may be inside users/settings |
| Analytics (dedicated page) | **Unclear** | Dashboard exists; full analytics suite unverified |
| SEO manager (dedicated) | **Unclear** | Not listed as folder name; may be per-page fields only |
| Menus | **Unclear** | May be part of site-builder |

## Cross-cutting
| Topic | Status | Notes |
|-------|--------|-------|
| i18n (AR/EN) | **Not confirmed** | RTL styles present; no locale routing/i18n library evident from quick scan |
| Payments | **Not confirmed** | Checkout exists; gateway integration unknown |
| Email (Resend) | Dependency present | Usage needs verification |
| File uploads | API `app/api/upload` + media admin | Storage policies/RLS must be audited in Supabase |
| Automated tests | **Missing** | No test scripts/config found |

*This matrix must be updated after runtime walkthrough and code deep-dive.*