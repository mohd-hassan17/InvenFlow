-- ============================================
-- InfiSpark ERP - Database Setup Script
-- ============================================
-- Run this in your Supabase SQL Editor

-- ============================================
-- 1. CREATE UPDATE TIMESTAMP FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 2. CREATE USER ROLE TYPE (if not exists)
-- ============================================
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('employee', 'manager', 'admin');
  END IF;
END $$;

-- ============================================
-- 3. ENABLE RLS ON PROFILES TABLE
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "profiles: users can view own" ON profiles;
DROP POLICY IF EXISTS "profiles: users can update own" ON profiles;
DROP POLICY IF EXISTS "profiles: admins can view all" ON profiles;

-- Users can view their own profile
CREATE POLICY "profiles: users can view own"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Admins can view all profiles
CREATE POLICY "profiles: admins can view all"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  );

-- Users can update their own profile
CREATE POLICY "profiles: users can update own"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ============================================
-- 4. ENABLE RLS ON INVENTORY TABLE
-- ============================================
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "inventory: anyone can read" ON inventory;
DROP POLICY IF EXISTS "inventory: admins can insert" ON inventory;
DROP POLICY IF EXISTS "inventory: admins can update" ON inventory;

-- Everyone can read inventory
CREATE POLICY "inventory: anyone can read"
  ON inventory FOR SELECT
  USING (true);

-- Only admins can insert inventory items
CREATE POLICY "inventory: admins can insert"
  ON inventory FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  );

-- Only admins can update inventory
CREATE POLICY "inventory: admins can update"
  ON inventory FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  );

-- ============================================
-- 5. ENABLE RLS ON REQUESTS TABLE (ALREADY DONE)
-- ============================================
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "requests: employee read own" ON requests;
DROP POLICY IF EXISTS "requests: manager/admin read all" ON requests;
DROP POLICY IF EXISTS "requests: employee insert" ON requests;
DROP POLICY IF EXISTS "requests: manager/admin update" ON requests;
DROP POLICY IF EXISTS "requests: employee delete own pending" ON requests;

-- Employees see only their own requests
CREATE POLICY "requests: employee read own"
  ON requests FOR SELECT
  USING (employee_id = auth.uid());

-- Managers and admins see all requests
CREATE POLICY "requests: manager/admin read all"
  ON requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('manager', 'admin')
    )
  );

-- Employees can only create their own requests
CREATE POLICY "requests: employee insert"
  ON requests FOR INSERT
  WITH CHECK (
    employee_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'employee'
    )
  );

-- Managers and admins can update (approve/reject)
CREATE POLICY "requests: manager/admin update"
  ON requests FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('manager', 'admin')
    )
  );

-- Employees can delete only their own pending requests
CREATE POLICY "requests: employee delete own pending"
  ON requests FOR DELETE
  USING (
    employee_id = auth.uid()
    AND status = 'pending'
  );

-- ============================================
-- 6. CREATE STORAGE BUCKET FOR RECEIPTS
-- ============================================
-- Note: You need to do this via the Supabase Dashboard
-- Storage -> Create Bucket -> Name: "request-receipts" -> Make it Private

-- After creating the bucket, run these SQL commands:
INSERT INTO storage.buckets (id, name, public)
VALUES ('request-receipts', 'request-receipts', false)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated downloads" ON storage.objects;

-- Allow authenticated users to upload
CREATE POLICY "Allow authenticated uploads"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'request-receipts'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow authenticated users to download their own files
CREATE POLICY "Allow authenticated downloads"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'request-receipts'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================
-- 7. CREATE PROCESS ITEM REQUEST FUNCTION
-- ============================================
DROP FUNCTION IF EXISTS process_item_request(UUID, UUID, INTEGER);

CREATE OR REPLACE FUNCTION process_item_request(
  p_request_id UUID,
  p_reviewed_by UUID,
  p_action INTEGER  -- 1 for approve, 0 for reject
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_request RECORD;
  v_item RECORD;
  v_response JSONB;
BEGIN
  -- Start transaction
  BEGIN
    -- Lock and fetch the request
    SELECT * INTO v_request
    FROM requests
    WHERE id = p_request_id
    FOR UPDATE;

    IF v_request IS NULL THEN
      RETURN jsonb_build_object('success', false, 'error', 'Request not found');
    END IF;

    -- Check if already processed
    IF v_request.status != 'pending' THEN
      RETURN jsonb_build_object('success', false, 'error', 'Request already processed');
    END IF;

    -- Fetch item
    SELECT * INTO v_item
    FROM inventory
    WHERE id = v_request.item_id
    FOR UPDATE;

    IF v_item IS NULL THEN
      RETURN jsonb_build_object('success', false, 'error', 'Item not found');
    END IF;

    -- If approving, check stock
    IF p_action = 1 THEN
      IF v_item.available_stock < v_request.quantity THEN
        RETURN jsonb_build_object('success', false, 'error', 'Insufficient stock');
      END IF;

      -- Update request status
      UPDATE requests
      SET 
        status = 'approved',
        reviewed_by = p_reviewed_by,
        reviewed_at = NOW(),
        updated_at = NOW()
      WHERE id = p_request_id;

      -- Update inventory
      UPDATE inventory
      SET
        available_stock = available_stock - v_request.quantity,
        updated_at = NOW()
      WHERE id = v_request.item_id;

      v_response := jsonb_build_object(
        'success', true,
        'message', 'Request approved',
        'status', 'approved'
      );
    ELSE
      -- Reject request
      UPDATE requests
      SET 
        status = 'rejected',
        reviewed_by = p_reviewed_by,
        reviewed_at = NOW(),
        updated_at = NOW()
      WHERE id = p_request_id;

      v_response := jsonb_build_object(
        'success', true,
        'message', 'Request rejected',
        'status', 'rejected'
      );
    END IF;

    RETURN v_response;

  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM
    );
  END;
END;
$$;

-- ============================================
-- 8. CREATE INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX IF NOT EXISTS idx_requests_employee_id ON requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_requests_item_id ON requests(item_id);
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON requests(created_at);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- ============================================
-- SETUP COMPLETE!
-- ============================================
-- You can now use the app. 
-- Make sure to:
-- 1. Create the "request-receipts" bucket in Storage section
-- 2. Set email verification to OFF in Authentication settings
-- 3. Test login/signup functionality
