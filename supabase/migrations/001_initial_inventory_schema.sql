-- ============================================================================
-- Supabase Migration: Initial Manufacturing Inventory Schema
-- File: 001_initial_inventory_schema.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. CLEANUP & TEARDOWN (Idempotent Migration Setup)
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trigger_process_stock_movement ON public.stock_movements;
DROP TRIGGER IF EXISTS trigger_set_updated_at_profiles ON public.profiles;
DROP TRIGGER IF EXISTS trigger_set_updated_at_locations ON public.locations;
DROP TRIGGER IF EXISTS trigger_set_updated_at_items ON public.items;
DROP TRIGGER IF EXISTS trigger_set_updated_at_batches ON public.inventory_batches;

DROP FUNCTION IF EXISTS public.process_stock_movement CASCADE;
DROP FUNCTION IF EXISTS public.set_updated_at CASCADE;
DROP FUNCTION IF EXISTS public.get_user_role CASCADE;

DROP TABLE IF EXISTS public.bill_of_materials CASCADE;
DROP TABLE IF EXISTS public.stock_movements CASCADE;
DROP TABLE IF EXISTS public.inventory_batches CASCADE;
DROP TABLE IF EXISTS public.items CASCADE;
DROP TABLE IF EXISTS public.locations CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

DROP TYPE IF EXISTS public.user_role CASCADE;
DROP TYPE IF EXISTS public.item_category CASCADE;
DROP TYPE IF EXISTS public.movement_type CASCADE;

-- ----------------------------------------------------------------------------
-- 1. ENUMS & DOMAINS
-- ----------------------------------------------------------------------------
CREATE TYPE public.user_role AS ENUM (
  'ADMIN',
  'WAREHOUSE_OPERATOR',
  'PLANT_MANAGER',
  'QUALITY_INSPECTOR'
);

CREATE TYPE public.item_category AS ENUM (
  'RAW_MATERIAL',
  'WIP',
  'FINISHED_GOOD'
);

CREATE TYPE public.movement_type AS ENUM (
  'RECEIVING',
  'TRANSFER',
  'PRODUCTION_CONSUME',
  'DISPATCH'
);

-- ----------------------------------------------------------------------------
-- 2. TABLES & CONSTRAINTS
-- ----------------------------------------------------------------------------

-- PROFILES (Extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role public.user_role NOT NULL DEFAULT 'WAREHOUSE_OPERATOR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- LOCATIONS (Plant areas, warehouse bins, line racks, shipping docks)
CREATE TABLE public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ITEMS (Master SKU Catalog)
CREATE TABLE public.items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category public.item_category NOT NULL,
  uom TEXT NOT NULL DEFAULT 'PCS',
  min_reorder_level NUMERIC(12, 4) NOT NULL DEFAULT 0.0000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INVENTORY BATCHES (Current stock levels grouped by item, location & lot)
CREATE TABLE public.inventory_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE RESTRICT,
  location_id UUID NOT NULL REFERENCES public.locations(id) ON DELETE RESTRICT,
  lot_number TEXT NOT NULL,
  quantity NUMERIC(12, 4) NOT NULL DEFAULT 0.0000 CHECK (quantity >= 0),
  expiry_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_item_location_lot UNIQUE (item_id, location_id, lot_number)
);

-- STOCK MOVEMENTS (Immutable transaction log)
CREATE TABLE public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type public.movement_type NOT NULL,
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE RESTRICT,
  lot_number TEXT NOT NULL,
  source_location_id UUID REFERENCES public.locations(id) ON DELETE RESTRICT,
  destination_location_id UUID REFERENCES public.locations(id) ON DELETE RESTRICT,
  quantity NUMERIC(12, 4) NOT NULL CHECK (quantity > 0),
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT check_location_provided CHECK (
    source_location_id IS NOT NULL OR destination_location_id IS NOT NULL
  )
);

-- BILL OF MATERIALS (BOM Relationships)
CREATE TABLE public.bill_of_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finished_good_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  raw_material_id UUID NOT NULL REFERENCES public.items(id) ON DELETE RESTRICT,
  required_quantity NUMERIC(12, 4) NOT NULL CHECK (required_quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_bom_pair UNIQUE (finished_good_id, raw_material_id)
);

-- ----------------------------------------------------------------------------
-- 3. HIGH-PERFORMANCE INDEXES
-- ----------------------------------------------------------------------------
CREATE INDEX idx_items_sku ON public.items(sku);
CREATE INDEX idx_inventory_batches_lot ON public.inventory_batches(lot_number);
CREATE INDEX idx_inventory_batches_location ON public.inventory_batches(location_id);
CREATE INDEX idx_stock_movements_item ON public.stock_movements(item_id);
CREATE INDEX idx_stock_movements_created ON public.stock_movements(created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. AUTOMATED BUSINESS LOGIC (POSTGRES FUNCTIONS & TRIGGERS)
-- ----------------------------------------------------------------------------

-- Trigger Function: Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_updated_at_profiles
BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trigger_set_updated_at_locations
BEFORE UPDATE ON public.locations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trigger_set_updated_at_items
BEFORE UPDATE ON public.items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trigger_set_updated_at_batches
BEFORE UPDATE ON public.inventory_batches FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- Trigger Function: Atomic Stock Movement Processing & Negative Inventory Prevention
CREATE OR REPLACE FUNCTION public.process_stock_movement()
RETURNS TRIGGER AS $$
DECLARE
  v_current_stock NUMERIC(12, 4);
BEGIN
  -- 1. Decrement Source Location Inventory Batch (if applicable)
  IF NEW.source_location_id IS NOT NULL THEN
    SELECT quantity INTO v_current_stock
    FROM public.inventory_batches
    WHERE item_id = NEW.item_id
      AND location_id = NEW.source_location_id
      AND lot_number = NEW.lot_number
    FOR UPDATE;

    IF v_current_stock IS NULL OR v_current_stock < NEW.quantity THEN
      RAISE EXCEPTION 'Insufficient stock in source location %. Current stock: %, requested: %',
        NEW.source_location_id, COALESCE(v_current_stock, 0), NEW.quantity;
    END IF;

    UPDATE public.inventory_batches
    SET quantity = quantity - NEW.quantity
    WHERE item_id = NEW.item_id
      AND location_id = NEW.source_location_id
      AND lot_number = NEW.lot_number;
  END IF;

  -- 2. Increment Destination Location Inventory Batch (if applicable)
  IF NEW.destination_location_id IS NOT NULL THEN
    INSERT INTO public.inventory_batches (item_id, location_id, lot_number, quantity)
    VALUES (NEW.item_id, NEW.destination_location_id, NEW.lot_number, NEW.quantity)
    ON CONFLICT (item_id, location_id, lot_number)
    DO UPDATE SET quantity = public.inventory_batches.quantity + EXCLUDED.quantity;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_process_stock_movement
AFTER INSERT ON public.stock_movements
FOR EACH ROW EXECUTE FUNCTION public.process_stock_movement();

-- ----------------------------------------------------------------------------
-- 5. SUPABASE REALTIME SUBSCRIPTIONS
-- ----------------------------------------------------------------------------
ALTER PUBLICATION supabase_realtime ADD TABLE public.inventory_batches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stock_movements;

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_of_materials ENABLE ROW LEVEL SECURITY;

-- Helper Function: Check User Role from Profiles
CREATE OR REPLACE FUNCTION public.get_user_role(p_user_id UUID)
RETURNS public.user_role AS $$
  SELECT role FROM public.profiles WHERE id = p_user_id;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- READ POLICIES (All authenticated users can read plant inventory data)
CREATE POLICY "Allow authenticated read on locations" ON public.locations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read on items" ON public.items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read on inventory_batches" ON public.inventory_batches FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read on stock_movements" ON public.stock_movements FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read on bill_of_materials" ON public.bill_of_materials FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read on profiles" ON public.profiles FOR SELECT TO authenticated USING (true);

-- WRITE POLICIES (Role-based access control)
-- Stock Movements: ADMIN, WAREHOUSE_OPERATOR, PLANT_MANAGER
CREATE POLICY "Allow operators to insert stock_movements" ON public.stock_movements
FOR INSERT TO authenticated WITH CHECK (
  public.get_user_role(auth.uid()) IN ('ADMIN', 'WAREHOUSE_OPERATOR', 'PLANT_MANAGER')
);

-- Master SKUs, Locations & BOM: Only ADMIN and PLANT_MANAGER
CREATE POLICY "Allow managers to write locations" ON public.locations
FOR ALL TO authenticated USING (
  public.get_user_role(auth.uid()) IN ('ADMIN', 'PLANT_MANAGER')
);

CREATE POLICY "Allow managers to write items" ON public.items
FOR ALL TO authenticated USING (
  public.get_user_role(auth.uid()) IN ('ADMIN', 'PLANT_MANAGER')
);

CREATE POLICY "Allow managers to write bill_of_materials" ON public.bill_of_materials
FOR ALL TO authenticated USING (
  public.get_user_role(auth.uid()) IN ('ADMIN', 'PLANT_MANAGER')
);
