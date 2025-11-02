-- ============================================================================
-- UPDATE TICKET STATES: Replace 'waiting_customer' with 'on_hold'
-- ============================================================================

-- Step 1: Update any existing tickets with 'waiting_customer' to 'on_hold'
UPDATE support_tickets
SET status = 'on_hold'
WHERE status = 'waiting_customer';

-- Step 2: Drop the existing CHECK constraint
ALTER TABLE support_tickets
DROP CONSTRAINT IF EXISTS support_tickets_status_check;

-- Step 3: Add new CHECK constraint with 'on_hold' instead of 'waiting_customer'
ALTER TABLE support_tickets
ADD CONSTRAINT support_tickets_status_check
CHECK (status IN ('open', 'in_progress', 'on_hold', 'resolved', 'closed'));

-- Step 4: Verify the change
SELECT
  'Ticket states updated successfully!' as status,
  COUNT(*) FILTER (WHERE status = 'on_hold') as on_hold_count,
  COUNT(*) FILTER (WHERE status = 'open') as open_count,
  COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress_count,
  COUNT(*) FILTER (WHERE status = 'resolved') as resolved_count,
  COUNT(*) FILTER (WHERE status = 'closed') as closed_count,
  COUNT(*) as total_tickets
FROM support_tickets;
