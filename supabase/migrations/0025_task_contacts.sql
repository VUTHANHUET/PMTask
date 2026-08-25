-- Migration: tạo bảng task_contacts (1-N với tasks, tối đa 3 đầu mối/task)
-- Rollback: DROP TRIGGER enforce_max_contacts ON task_contacts; DROP FUNCTION check_max_contacts(); DROP TABLE task_contacts; ALTER TABLE tasks ADD COLUMN contact_name TEXT, ADD COLUMN contact_info TEXT;

-- ===== 1. Tạo bảng =====
CREATE TABLE task_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  contact_name TEXT NOT NULL DEFAULT '',
  organization TEXT NOT NULL DEFAULT '',
  contact_info TEXT NOT NULL DEFAULT '',
  sort_order SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_task_contacts_task_id ON task_contacts(task_id);

-- ===== 2. Trigger giới hạn tối đa 3 đầu mối/task =====
CREATE OR REPLACE FUNCTION check_max_contacts()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM task_contacts WHERE task_id = NEW.task_id) >= 3 THEN
    RAISE EXCEPTION 'Tối đa 3 đầu mối phối hợp cho mỗi task';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_max_contacts
  BEFORE INSERT ON task_contacts
  FOR EACH ROW
  EXECUTE FUNCTION check_max_contacts();

-- ===== 3. RLS (dùng helper function giống pattern dự án) =====
ALTER TABLE task_contacts ENABLE ROW LEVEL SECURITY;

-- Xem: phải là thành viên dự án của task đó
CREATE POLICY "task_contacts_select"
  ON task_contacts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM tasks t
      WHERE t.id = task_contacts.task_id
        AND public.is_project_member(t.project_id)
    )
  );

-- Thêm/sửa/xoá: phải là PM hoặc Admin
CREATE POLICY "task_contacts_manage"
  ON task_contacts FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM tasks t
      WHERE t.id = task_contacts.task_id
        AND (public.is_admin() OR public.is_project_pm(t.project_id))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM tasks t
      WHERE t.id = task_contacts.task_id
        AND (public.is_admin() OR public.is_project_pm(t.project_id))
    )
  );

-- ===== 4. Migrate dữ liệu cũ =====
INSERT INTO task_contacts (task_id, contact_name, organization, contact_info, sort_order)
SELECT id, COALESCE(contact_name, ''), '', COALESCE(contact_info, ''), 0
FROM tasks
WHERE (contact_name IS NOT NULL AND contact_name != '')
   OR (contact_info IS NOT NULL AND contact_info != '');

-- ===== 5. Drop view trước khi xoá cột (view dùng t.* sẽ lỗi nếu cột bị mất) =====
DROP VIEW IF EXISTS public.tasks_with_computed_status;

-- ===== 6. Xoá cột cũ =====
ALTER TABLE tasks DROP COLUMN IF EXISTS contact_name;
ALTER TABLE tasks DROP COLUMN IF EXISTS contact_info;

-- ===== 7. Tạo lại view (khai triển t.* không còn cột contact) =====
CREATE VIEW public.tasks_with_computed_status
WITH (security_invoker = true)
AS
SELECT
  t.*,
  CASE
    WHEN public.task_is_overdue(t.deadline, t.status) THEN 'overdue'::public.task_status
    ELSE t.status
  END AS effective_status
FROM public.tasks t;
