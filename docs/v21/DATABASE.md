# Database

`products` represents one sellable variant per SKU (a flat variant design, not a multi-variant parent grouping yet). SKU is immutable from the product editor. `product_images` has ordered images tied to SKU. `warehouses`, `inventory_balances`, `inventory_movements`, `price_history`, `partnership_inquiries`, `user_roles`, `site_settings`, `audit_logs` are separate tables. Categories are strings on products; normalized collection/brand tables are not implemented. Stocktake session/item schema reserved; no approval RPC yet.

`public_catalogue()` projects only published records with images, verified official details, and stock visibility setting. Anonymous table access is revoked. `save_product()` checks owner/catalogue role, price changes require OWNER and reason, requires existing photo for publishing. `record_movement()` locks per request and SKU, validates permission and quantity, uses transactional updates and DB constraints, logs old/new balances; transfer is two balances in same transaction. Reservation is aggregate (not per-customer reservation record). Unknown stock is no balance row. Physical = sellable + damaged; available = sellable - reserved. Seed never initializes inventory.

RLS enabled on all app tables. Authenticated roles have explicit grants; direct stock writes and movement updates/deletes are not granted. SECURITY DEFINER functions have explicit role checks (except public projection by design) and fixed search_path. Schema has not been executed against real PostgreSQL/Supabase in this environment; apply staging and review advisors before go-live.

Sources: Supabase docs https://supabase.com/docs/guides/api/securing-your-api and https://supabase.com/docs/guides/database/postgres/row-level-security.
