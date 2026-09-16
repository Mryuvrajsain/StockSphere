-- ============================================================================
-- Supabase SQL Seed Script: Manufacturing Inventory Dummy Data
-- File: supabase/seed.sql
-- ============================================================================

-- 1. SEED LOCATIONS
INSERT INTO public.locations (id, name, code, description)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Receiving Dock 1', 'LOC-REC-BAY1', 'Inbound raw materials receiving bay'),
  ('22222222-2222-2222-2222-222222222222', 'Main Warehouse - Rack A1', 'LOC-WH-A1', 'Primary raw materials storage rack'),
  ('33333333-3333-3333-3333-333333333333', 'Main Warehouse - Rack B4', 'LOC-WH-B4', 'Bulk metals and alloys storage'),
  ('44444444-4444-4444-4444-444444444444', 'Production Line 1 - Buffer', 'LOC-LINE1-BUF', 'Line 1 WIP feed buffer'),
  ('55555555-5555-5555-5555-555555555555', 'Dispatch Bay 2', 'LOC-[#DISPATCH-2]', 'Outbound finished goods shipping stage')
ON CONFLICT (code) DO NOTHING;

-- 2. SEED MASTER ITEMS (SKUs)
INSERT INTO public.items (id, sku, name, category, uom, min_reorder_level)
VALUES
  ('a1111111-1111-1111-1111-111111111111', 'RM-STEEL-001', 'Cold Rolled Steel Sheet 2mm', 'RAW_MATERIAL', 'KG', 500.0000),
  ('a2222222-2222-2222-2222-222222222222', 'RM-ALUM-402', 'Aluminum Alloy Ingot 50kg', 'RAW_MATERIAL', 'KG', 400.0000),
  ('a3333333-3333-3333-3333-333333333333', 'RM-COPPER-W10', 'Enameled Copper Wire 1.5mm', 'RAW_MATERIAL', 'PCS', 100.0000),
  ('a4444444-4444-4444-4444-444444444444', 'WIP-MOTOR-SUB', 'Electric Motor Rotor Sub-Assembly', 'WIP', 'PCS', 30.0000),
  ('a5555555-5555-5555-5555-555555555555', 'FG-PUMP-500', 'Industrial Centrifugal Water Pump 5HP', 'FINISHED_GOOD', 'PCS', 50.0000)
ON CONFLICT (sku) DO NOTHING;

-- 3. SEED INVENTORY BATCHES (Stock Levels)
INSERT INTO public.inventory_batches (item_id, location_id, lot_number, quantity, expiry_date)
VALUES
  ('a1111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'LOT-2026-07-A', 120.0000, '2028-12-31'),
  ('a2222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'LOT-2026-06-C', 450.0000, '2029-06-30'),
  ('a3333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'LOT-COP-332', 15.0000, '2027-10-15'),
  ('a4444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444', 'LOT-WIP-992', 85.0000, NULL),
  ('a5555555-5555-5555-5555-555555555555', '55555555-5555-5555-5555-555555555555', 'LOT-FG-881', 210.0000, NULL)
ON CONFLICT (item_id, location_id, lot_number) DO NOTHING;

-- 4. SEED BILL OF MATERIALS (BOM MAPPING)
INSERT INTO public.bill_of_materials (finished_good_id, raw_material_id, required_quantity)
VALUES
  ('a5555555-5555-5555-5555-555555555555', 'a1111111-1111-1111-1111-111111111111', 2.5000),
  ('a5555555-5555-5555-5555-555555555555', 'a3333333-3333-3333-3333-333333333333', 0.8000)
ON CONFLICT (finished_good_id, raw_material_id) DO NOTHING;

-- 5. SEED HISTORICAL STOCK MOVEMENTS
INSERT INTO public.stock_movements (type, item_id, lot_number, destination_location_id, quantity)
VALUES
  ('RECEIVING', 'a1111111-1111-1111-1111-111111111111', 'LOT-2026-07-A', '11111111-1111-1111-1111-111111111111', 500.0000),
  ('TRANSFER', 'a1111111-1111-1111-1111-111111111111', 'LOT-2026-07-A', '22222222-2222-2222-2222-222222222222', 380.0000),
  ('RECEIVING', 'a5555555-5555-5555-5555-555555555555', 'LOT-FG-881', '55555555-5555-5555-5555-555555555555', 210.0000);
