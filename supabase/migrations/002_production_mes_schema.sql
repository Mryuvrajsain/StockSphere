-- ============================================================================
-- Supabase Migration: Production-Grade MES Schema Hardening
-- File: 002_production_mes_schema.sql
-- ============================================================================

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE public.lot_status AS ENUM ('QUARANTINE', 'RELEASED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.po_status AS ENUM ('DRAFT', 'OPEN', 'PARTIALLY_RECEIVED', 'CLOSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Add new movement types if not exist
ALTER TYPE public.movement_type ADD VALUE IF NOT EXISTS 'ADJUSTMENT';
ALTER TYPE public.movement_type ADD VALUE IF NOT EXISTS 'SCRAP';
ALTER TYPE public.movement_type ADD VALUE IF NOT EXISTS 'RETURN_TO_VENDOR';

-- 2. SUPPLIERS & PURCHASE ORDERS
CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  contact_email TEXT,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_number TEXT NOT NULL UNIQUE,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  status public.po_status NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.purchase_order_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE RESTRICT,
  ordered_qty NUMERIC(12, 4) NOT NULL CHECK (ordered_qty > 0),
  received_qty NUMERIC(12, 4) NOT NULL DEFAULT 0 CHECK (received_qty >= 0),
  uom TEXT NOT NULL DEFAULT 'PCS',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. LOTS TABLE & REFACTOR INVENTORY BATCHES
CREATE TABLE IF NOT EXISTS public.lots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE RESTRICT,
  lot_number TEXT NOT NULL,
  manufacture_date DATE,
  expiry_date DATE,
  status public.lot_status NOT NULL DEFAULT 'QUARANTINE',
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  supplier_lot_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_item_lot_number UNIQUE (item_id, lot_number)
);

-- Add lot_id to inventory_batches
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'inventory_batches' AND column_name = 'lot_id'
  ) THEN
    ALTER TABLE public.inventory_batches ADD COLUMN lot_id UUID REFERENCES public.lots(id) ON DELETE RESTRICT;
  END IF;
END $$;

-- Add lot_id to stock_movements
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'stock_movements' AND column_name = 'lot_id'
  ) THEN
    ALTER TABLE public.stock_movements ADD COLUMN lot_id UUID REFERENCES public.lots(id) ON DELETE RESTRICT;
  END IF;
END $$;

-- 4. AUDIT LOGGING SYSTEM
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL,
  record_id UUID NOT NULL,
  action TEXT NOT NULL,
  old_value JSONB,
  new_value JSONB,
  user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.log_audit_event()
RETURNS TRIGGER AS $$
DECLARE
  v_old JSONB := NULL;
  v_new JSONB := NULL;
  v_record_id UUID;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_old := to_jsonb(OLD);
    v_record_id := OLD.id;
  ELSIF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
    v_record_id := NEW.id;
  ELSIF TG_OP = 'INSERT' THEN
    v_new := to_jsonb(NEW);
    v_record_id := NEW.id;
  END IF;

  INSERT INTO public.audit_logs (table_name, record_id, action, old_value, new_value, user_id)
  VALUES (TG_TABLE_NAME, v_record_id, TG_OP, v_old, v_new, auth.uid());

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_audit_stock_movements ON public.stock_movements;
CREATE TRIGGER trigger_audit_stock_movements
AFTER INSERT OR UPDATE OR DELETE ON public.stock_movements
FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS trigger_audit_lots ON public.lots;
CREATE TRIGGER trigger_audit_lots
AFTER INSERT OR UPDATE OR DELETE ON public.lots
FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

-- 5. ATOMIC QC GUARD TRIGGER: BLOCK UNRELEASED LOTS FROM PRODUCTION/DISPATCH
CREATE OR REPLACE FUNCTION public.check_lot_status()
RETURNS TRIGGER AS $$
DECLARE
  v_lot_status public.lot_status;
  v_lot_number TEXT;
BEGIN
  -- Only validate for consumption or dispatch
  IF NEW.type IN ('PRODUCTION_CONSUME', 'DISPATCH') THEN
    IF NEW.lot_id IS NOT NULL THEN
      SELECT status, lot_number INTO v_lot_status, v_lot_number
      FROM public.lots
      WHERE id = NEW.lot_id;
    ELSIF NEW.item_id IS NOT NULL AND NEW.lot_number IS NOT NULL THEN
      SELECT status, lot_number INTO v_lot_status, v_lot_number
      FROM public.lots
      WHERE item_id = NEW.item_id AND lot_number = NEW.lot_number;
    END IF;

    IF v_lot_status IS NULL THEN
      RAISE EXCEPTION 'Lot % not found in quality system.', COALESCE(v_lot_number, NEW.lot_number);
    END IF;

    IF v_lot_status != 'RELEASED' THEN
      RAISE EXCEPTION 'Quality Guard Rejection: Lot % is currently in % status. Stock cannot be consumed or dispatched until released by QC.', 
        COALESCE(v_lot_number, NEW.lot_number), v_lot_status;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_check_lot_status ON public.stock_movements;
CREATE TRIGGER trigger_check_lot_status
BEFORE INSERT ON public.stock_movements
FOR EACH ROW EXECUTE FUNCTION public.check_lot_status();

-- 6. REAL-TIME AGGREGATED STOCK VIEW (v_stock_overview)
CREATE OR REPLACE VIEW public.v_stock_overview AS
SELECT
  i.id AS item_id,
  i.sku,
  i.name AS item_name,
  i.category,
  i.uom,
  i.min_reorder_level,
  l.id AS location_id,
  l.code AS location_code,
  l.name AS location_name,
  COALESCE(SUM(b.quantity), 0) AS total_quantity,
  COALESCE(SUM(CASE WHEN lot.status = 'RELEASED' THEN b.quantity ELSE 0 END), 0) AS available_quantity,
  COALESCE(SUM(CASE WHEN lot.status = 'QUARANTINE' THEN b.quantity ELSE 0 END), 0) AS quarantined_quantity,
  COALESCE(SUM(CASE WHEN lot.status = 'REJECTED' THEN b.quantity ELSE 0 END), 0) AS rejected_quantity,
  COUNT(DISTINCT lot.id) AS active_lots_count,
  MIN(CASE WHEN lot.status = 'RELEASED' AND b.quantity > 0 THEN lot.expiry_date END) AS earliest_expiring_date,
  CASE
    WHEN COALESCE(SUM(b.quantity), 0) <= (i.min_reorder_level * 0.5) THEN 'CRITICAL'
    WHEN COALESCE(SUM(b.quantity), 0) <= i.min_reorder_level THEN 'LOW_STOCK'
    ELSE 'OPTIMAL'
  END AS stock_health
FROM public.items i
CROSS JOIN public.locations l
LEFT JOIN public.inventory_batches b ON b.item_id = i.id AND b.location_id = l.id
LEFT JOIN public.lots lot ON (b.lot_id = lot.id OR (b.item_id = lot.item_id AND b.lot_number = lot.lot_number))
GROUP BY i.id, i.sku, i.name, i.category, i.uom, i.min_reorder_level, l.id, l.code, l.name;

-- 7. RLS POLICIES FOR NEW TABLES
ALTER TABLE public.lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read on lots" ON public.lots FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read on suppliers" ON public.suppliers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read on purchase_orders" ON public.purchase_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read on purchase_order_lines" ON public.purchase_order_lines FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read on audit_logs" ON public.audit_logs FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow operators to insert/update lots" ON public.lots FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow operators to write purchase_orders" ON public.purchase_orders FOR ALL TO authenticated USING (true);

-- ponytail: Consolidated MES migration script with audit logging, lot status guards, and aggregated real-time stock view.
