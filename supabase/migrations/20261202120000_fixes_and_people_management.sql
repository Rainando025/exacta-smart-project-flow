-- ==============================================================================
-- 1. FIX ATTACHMENTS FOR DOCUMENTS (ensure document_id + dynamic constraint + storage RLS)
-- ==============================================================================
ALTER TABLE public.attachments
  ADD COLUMN IF NOT EXISTS document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_attachments_document_id ON public.attachments(document_id);

-- Drop any legacy check constraint on attachments that didn't include document_id
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.attachments'::regclass
      AND contype = 'c'
  LOOP
    EXECUTE format('ALTER TABLE public.attachments DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE public.attachments
  ADD CONSTRAINT attachments_target_check
  CHECK (task_id IS NOT NULL OR project_id IS NOT NULL OR document_id IS NOT NULL);

-- Recreate clean RLS policies on public.attachments (drop any stale/restrictive policies)
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'attachments'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.attachments', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "attachments_select_authenticated"
  ON public.attachments FOR SELECT TO authenticated
  USING (
    auth.uid() = uploaded_by
    OR task_id IS NOT NULL
    OR project_id IS NOT NULL
    OR (document_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.documents d WHERE d.id = attachments.document_id))
  );

CREATE POLICY "attachments_insert_authenticated"
  ON public.attachments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = uploaded_by);

CREATE POLICY "attachments_update_owner_or_gestor"
  ON public.attachments FOR UPDATE TO authenticated
  USING (auth.uid() = uploaded_by OR public.is_at_least('gestor'));

CREATE POLICY "attachments_delete_owner_or_gestor"
  ON public.attachments FOR DELETE TO authenticated
  USING (auth.uid() = uploaded_by OR public.is_at_least('gestor'));

INSERT INTO storage.buckets (id, name, public)
VALUES ('attachments', 'attachments', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Authenticated read attachments bucket" ON storage.objects;
CREATE POLICY "Authenticated read attachments bucket"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'attachments');

DROP POLICY IF EXISTS "Authenticated upload attachments bucket" ON storage.objects;
CREATE POLICY "Authenticated upload attachments bucket"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'attachments');

DROP POLICY IF EXISTS "Owner or admin delete attachments bucket" ON storage.objects;
CREATE POLICY "Owner or admin delete attachments bucket"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'attachments' AND (auth.uid() = owner OR public.is_at_least('admin')));

-- ==============================================================================
-- 2. GESTÃO VISUAL: Compartilhamento por usuário (qualquer setor) e acesso via Projeto
-- ==============================================================================
ALTER TABLE public.visual_boards
  ADD COLUMN IF NOT EXISTS shared_user_ids uuid[] NOT NULL DEFAULT '{}'::uuid[];

CREATE INDEX IF NOT EXISTS idx_visual_boards_shared_users
  ON public.visual_boards USING GIN (shared_user_ids);

CREATE OR REPLACE FUNCTION public.can_access_project_member(p_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.can_access_project(p_id)
    OR EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.project_id = p_id
        AND (t.assignee_id = auth.uid() OR t.creator_id = auth.uid())
    );
$$;

DROP POLICY IF EXISTS "Visual boards viewable by team or gestor" ON public.visual_boards;
DROP POLICY IF EXISTS "Visual boards viewable by owner, shared users, project or team" ON public.visual_boards;
CREATE POLICY "Visual boards viewable by owner, shared users, project or team"
  ON public.visual_boards FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR auth.uid() = ANY(shared_user_ids)
    OR (project_id IS NOT NULL AND public.can_access_project_member(project_id))
    OR (
      is_collaborative = true
      AND public.my_department_id() IS NOT NULL
      AND COALESCE(department_id, public.user_department_id(user_id)) = public.my_department_id()
    )
    OR (
      public.is_at_least('gestor')
      AND public.my_department_id() IS NOT NULL
      AND COALESCE(department_id, public.user_department_id(user_id)) = public.my_department_id()
    )
  );

DROP POLICY IF EXISTS "Visual boards updatable by team or gestor" ON public.visual_boards;
DROP POLICY IF EXISTS "Visual boards updatable by owner, shared users, project or team" ON public.visual_boards;
CREATE POLICY "Visual boards updatable by owner, shared users, project or team"
  ON public.visual_boards FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    OR auth.uid() = ANY(shared_user_ids)
    OR (project_id IS NOT NULL AND public.can_access_project_member(project_id))
    OR (
      is_collaborative = true
      AND public.my_department_id() IS NOT NULL
      AND COALESCE(department_id, public.user_department_id(user_id)) = public.my_department_id()
    )
    OR (
      public.is_at_least('gestor')
      AND public.my_department_id() IS NOT NULL
      AND COALESCE(department_id, public.user_department_id(user_id)) = public.my_department_id()
    )
  );

-- ==============================================================================
-- 3. GESTÃO DE PESSOAS: Missão/Visão/Valores, Análise DISC e Organograma
-- ==============================================================================

-- 3.1 Missão, Visão e Valores da Organização (editável pelo admin, visível a todos)
CREATE TABLE IF NOT EXISTS public.org_culture (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission text NOT NULL DEFAULT '',
  vision text NOT NULL DEFAULT '',
  values_list jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.org_culture ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org culture viewable by all authenticated" ON public.org_culture;
CREATE POLICY "Org culture viewable by all authenticated"
  ON public.org_culture FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Org culture editable by admin" ON public.org_culture;
CREATE POLICY "Org culture editable by admin"
  ON public.org_culture FOR ALL TO authenticated
  USING (public.is_at_least('admin'))
  WITH CHECK (public.is_at_least('admin'));

-- 3.2 Análise de Perfil DISC
CREATE TABLE IF NOT EXISTS public.disc_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  d_score integer NOT NULL DEFAULT 0,
  i_score integer NOT NULL DEFAULT 0,
  s_score integer NOT NULL DEFAULT 0,
  c_score integer NOT NULL DEFAULT 0,
  primary_profile text NOT NULL,
  secondary_profile text,
  answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  shared_user_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.disc_assessments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "DISC viewable by owner, target, shared or gestor" ON public.disc_assessments;
CREATE POLICY "DISC viewable by owner, target, shared or gestor"
  ON public.disc_assessments FOR SELECT TO authenticated
  USING (
    auth.uid() = created_by
    OR auth.uid() = target_user_id
    OR auth.uid() = ANY(shared_user_ids)
    OR public.is_at_least('gestor')
  );

DROP POLICY IF EXISTS "DISC insertable by authenticated" ON public.disc_assessments;
CREATE POLICY "DISC insertable by authenticated"
  ON public.disc_assessments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "DISC updatable by owner or gestor" ON public.disc_assessments;
CREATE POLICY "DISC updatable by owner or gestor"
  ON public.disc_assessments FOR UPDATE TO authenticated
  USING (auth.uid() = created_by OR public.is_at_least('gestor'));

DROP POLICY IF EXISTS "DISC deletable by owner or gestor" ON public.disc_assessments;
CREATE POLICY "DISC deletable by owner or gestor"
  ON public.disc_assessments FOR DELETE TO authenticated
  USING (auth.uid() = created_by OR public.is_at_least('gestor'));

-- 3.3 Organogramas
CREATE TABLE IF NOT EXISTS public.org_charts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  nodes jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_user_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.org_charts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org charts viewable by owner, shared, public or gestor" ON public.org_charts;
CREATE POLICY "Org charts viewable by owner, shared, public or gestor"
  ON public.org_charts FOR SELECT TO authenticated
  USING (
    auth.uid() = created_by
    OR auth.uid() = ANY(shared_user_ids)
    OR is_public = true
    OR public.is_at_least('gestor')
  );

DROP POLICY IF EXISTS "Org charts insertable by authenticated" ON public.org_charts;
CREATE POLICY "Org charts insertable by authenticated"
  ON public.org_charts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Org charts updatable by owner or gestor" ON public.org_charts;
CREATE POLICY "Org charts updatable by owner or gestor"
  ON public.org_charts FOR UPDATE TO authenticated
  USING (auth.uid() = created_by OR public.is_at_least('gestor'));

DROP POLICY IF EXISTS "Org charts deletable by owner or gestor" ON public.org_charts;
CREATE POLICY "Org charts deletable by owner or gestor"
  ON public.org_charts FOR DELETE TO authenticated
  USING (auth.uid() = created_by OR public.is_at_least('gestor'));

