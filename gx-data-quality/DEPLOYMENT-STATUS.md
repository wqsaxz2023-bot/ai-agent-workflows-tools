# GX deployment acceptance — 2026-11-03

Status: installed on the existing Alibaba Cloud server and connected to both existing backends. Both real logged-in browser checks completed successfully.

## User entrypoints
- E-commerce: https://ai-ecommerce-center.netlify.app/
- Overseas acquisition CRM: https://cool-manatee-523eac.netlify.app/
- Use the bottom-right 数据质量检查 button, then 开始只读检查.
- A manually requested check is normally picked up within 30 seconds. This installation does not schedule automatic business-data checks or repairs.

## Accepted results
Both reports were verified in the logged-in production pages at approximately 11:52 Asia/Shanghai:
- E-commerce: 300 daily SKU metric rows from the past 30 days (sampled) and 50 product cost rows; foundational checks passed.
- CRM: 300 currently accessible buyer rows (sampled); foundational checks passed.
- Both technical jobs completed on their first attempt, about 24–26 seconds after enqueueing.
- Database readback confirmed source snapshots were cleared after completion. Only reports remain in the private seven-day cache.
- Screenshots: ecommerce-gx-verified.jpg and crm-gx-verified.jpg.

## Final architecture
Existing browser login → new Supabase gx-data-quality Edge Function → existing scoped source queries → private technical job queue → Alibaba Cloud worker initiates signed outbound HTTPS calls → GX validation → private result cache → same logged-in page.

The original Alibaba Cloud server is AlibabaCloudLinux-vldv, Beijing, 2 vCPU / 2 GiB / 40 GiB. GX 1.24.1 runs in /home/admin/gx-data-quality/.venv. The final systemd service is gx-worker, enabled at boot, with restart protection and CPU/memory limits.

The worker's Ed25519 private key stays in /home/admin/gx-data-quality/worker-key.pem, mode 0600. Only its public key is registered in encrypted Supabase Vault. No Supabase service-role key or browser session token is placed on the worker. Worker signatures have a 120-second validity window; job leases prevent stale completion.

## Existing systems preserved
- E-commerce production Netlify deploy remains 6ae6b2d8dd4f149bf91c6a19.
- CRM production Netlify deploy remains 6ae6afcd33fd3cc8b102d3fe.
- Original application files, deployed functions, schedules, business records and existing business RLS policies were not changed.
- UI installed through Netlify response-time snippet injection, one snippet per site, id 0, title GX read-only data quality v2. Source: ui/gx-widget.js. It remains attached across normal deployments.
- New Supabase Edge Function: gx-data-quality, version 4.
- Additive technical DB objects: gx_validation_jobs, gx_runtime_config, gx_enqueue_job, gx_claim_job, gx_complete_job.
- The queue has RLS enabled and no direct anon/authenticated table grants. Runtime-config and worker RPCs are service-role only.
- E-commerce source reads reuse active ec_app_sessions/ec_app_users and existing store assignments.
- CRM source reads use the caller's JWT and existing buyers RLS. Job-result retrieval is limited to the initiating user and system.
- Neither outbound mail, ads, approvals, nor business calculations were modified.

## Exact rule scope and limitations
Current profiles check required columns, null/blank values, and duplicate IDs.
- Daily SKU metrics: id, store_id, metric_date, product_id.
- Products: id, store_id, sku; missing bare_product_cost or normal_outbound_shipping produces a warning, while zero remains valid.
- Buyers: id and company; missing website produces a warning. organization_id is not unconditionally required because shared platform records can legitimately have no organization.
- Each profile is limited to 300 rows. Daily metrics cover only the past 30 days.
- These are foundational checks, not a complete financial audit, date-format validation, website-reachability test, or data-truth verification.
- No automatic source-data repairs occur. Empty data is no_data, not a successful business validation.

## Verification
- GX install/import and pip check passed on the server.
- Synthetic valid, invalid, blank/empty, duplicate-ID, zero-cost and unknown-cost checks passed.
- Deno type checking, browser-script syntax checking and worker Python compilation passed.
- Invalid machine signatures are rejected; direct queue and privileged RPC access are denied to normal/anonymous roles.
- Both real account → scoped source → signed worker → GX → browser report paths passed.
- The server outbound HTTPS path was verified; source snapshots are removed upon completion.

## Transport decision and cleanup
Direct public HTTPS to the Beijing instance showed external connection resets despite healthy local TLS. A temporary Caddy/Cloudflare configuration was tested and superseded by the final outbound-only worker. The temporary GX DNS record and host-specific TLS rule were removed; original website/mail DNS records and the zone encryption setting were retained. The gx-https and gx-data-quality HTTP services were disabled. gx-worker is the final active service.

A ready e-commerce preview was never published. An incomplete CRM preview was canceled before publication. Experimental deployment scripts/UI pages and the direct-HTTPS v3 source remain as local evidence, not the production architecture.

## Operations
- Check service: sudo systemctl status gx-worker
- Read minimal worker events: sudo journalctl -u gx-worker --no-pager
- Restart after an intentional code update: sudo systemctl restart gx-worker
- Inspect private technical job status using service-side tooling only.
- Existing authoritative application source pointers from the Nov 1 release remain valid; this task's GX source is in this directory.

No credentials are included in this document.
