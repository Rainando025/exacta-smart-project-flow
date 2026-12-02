-- ==============================================================================
-- CHECKUP DE SEGURANÇA, ISOLAMENTO POR SETOR E PERMISSÕES
-- ==============================================================================

-- 1. BI & ANÁLISE: Apenas Gestor e Admin podem visualizar/acessar
DROP POLICY IF EXISTS "pages_select_with_access" ON public.bi_pages;
DROP POLICY IF EXISTS "pages_select_gestor_only" ON public.bi_pages;
CREATE POLICY "pages_select_gestor_only" ON public.bi_pages
  FOR SELECT TO authenticated
  USING (public.is_at_least('gestor'));

DROP POLICY IF EXISTS "pages_insert_own" ON public.bi_pages;
DROP POLICY IF EXISTS "pages_insert_gestor_only" ON public.bi_pages;
CREATE POLICY "pages_insert_gestor_only" ON public.bi_pages
  FOR INSERT TO authenticated
  WITH CHECK (public.is_at_least('gestor') AND owner_id = auth.uid());

DROP POLICY IF EXISTS "pages_update_editors" ON public.bi_pages;
DROP POLICY IF EXISTS "pages_update_gestor_only" ON public.bi_pages;
CREATE POLICY "pages_update_gestor_only" ON public.bi_pages
  FOR UPDATE TO authenticated
  USING (public.is_at_least('gestor'));

DROP POLICY IF EXISTS "pages_delete_own" ON public.bi_pages;
DROP POLICY IF EXISTS "pages_delete_gestor_only" ON public.bi_pages;
CREATE POLICY "pages_delete_gestor_only" ON public.bi_pages
  FOR DELETE TO authenticated
  USING (public.is_at_least('gestor') AND (owner_id = auth.uid() OR public.is_at_least('admin')));

DROP POLICY IF EXISTS "share_links_read_authenticated" ON public.bi_share_links;
DROP POLICY IF EXISTS "share_links_read_gestor_only" ON public.bi_share_links;
CREATE POLICY "share_links_read_gestor_only" ON public.bi_share_links
  FOR SELECT TO authenticated
  USING (public.is_at_least('gestor'));

-- 2. SKILLS (member_skill_scores): Usuário só vê as próprias notas; Gestor/Admin vê todas
DROP POLICY IF EXISTS "Leitura para todos autenticados" ON public.member_skill_scores;
DROP POLICY IF EXISTS "Skill scores viewable by self or gestor" ON public.member_skill_scores;
CREATE POLICY "Skill scores viewable by self or gestor"
  ON public.member_skill_scores FOR SELECT TO authenticated
  USING (
    member_id = auth.uid()
    OR public.is_at_least('gestor')
  );

-- 3. FEEDBACKS: Usuário só vê os próprios (recebidos ou enviados); Gestor/Admin vê todos
DROP POLICY IF EXISTS "Reviewee or reviewer or admin read feedbacks" ON public.feedbacks;
DROP POLICY IF EXISTS "Feedbacks viewable by self or gestor" ON public.feedbacks;
CREATE POLICY "Feedbacks viewable by self or gestor"
  ON public.feedbacks FOR SELECT TO authenticated
  USING (
    auth.uid() = reviewee_id
    OR auth.uid() = reviewer_id
    OR public.is_at_least('gestor')
  );

DROP POLICY IF EXISTS "Read competencies via parent feedback" ON public.feedback_competencies;
CREATE POLICY "Read competencies via parent feedback"
  ON public.feedback_competencies FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.feedbacks f
      WHERE f.id = feedback_competencies.feedback_id
        AND (
          f.reviewee_id = auth.uid()
          OR f.reviewer_id = auth.uid()
          OR public.is_at_least('gestor')
        )
    )
  );

-- 4. DOCUMENTOS: Visibilidade granular (private | department | users)
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'private',
  ADD COLUMN IF NOT EXISTS shared_user_ids uuid[] NOT NULL DEFAULT '{}'::uuid[];

ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_visibility_check;
ALTER TABLE public.documents
  ADD CONSTRAINT documents_visibility_check
  CHECK (visibility IN ('private', 'department', 'users'));

CREATE INDEX IF NOT EXISTS idx_documents_shared_users
  ON public.documents USING GIN (shared_user_ids);

DROP POLICY IF EXISTS "Documents viewable by same department or shared project" ON public.documents;
DROP POLICY IF EXISTS "Documents viewable by same department" ON public.documents;
DROP POLICY IF EXISTS "documents_select" ON public.documents;
DROP POLICY IF EXISTS "Documents granular visibility select" ON public.documents;
CREATE POLICY "Documents granular visibility select"
  ON public.documents FOR SELECT TO authenticated
  USING (
    auth.uid() = owner_id
    OR (visibility = 'department' AND public.same_department(owner_id))
    OR (visibility = 'users' AND auth.uid() = ANY(shared_user_ids))
    OR (visibility <> 'private' AND project_id IS NOT NULL AND public.can_access_project_member(project_id))
  );

DROP POLICY IF EXISTS "Documents updatable by same department" ON public.documents;
DROP POLICY IF EXISTS "documents_update" ON public.documents;
DROP POLICY IF EXISTS "Documents granular visibility update" ON public.documents;
CREATE POLICY "Documents granular visibility update"
  ON public.documents FOR UPDATE TO authenticated
  USING (
    auth.uid() = owner_id
    OR (visibility = 'department' AND public.same_department(owner_id))
    OR (visibility = 'users' AND auth.uid() = ANY(shared_user_ids))
    OR (visibility <> 'private' AND project_id IS NOT NULL AND public.can_access_project_member(project_id))
  );

-- 5. TAREFAS / AÇÕES: Compartilhamento explícito com outro setor ou usuários específicos
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS shared_department_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  ADD COLUMN IF NOT EXISTS shared_user_ids uuid[] NOT NULL DEFAULT '{}'::uuid[];

CREATE INDEX IF NOT EXISTS idx_tasks_shared_departments ON public.tasks USING GIN (shared_department_ids);
CREATE INDEX IF NOT EXISTS idx_tasks_shared_users ON public.tasks USING GIN (shared_user_ids);

DROP POLICY IF EXISTS "Tasks viewable by same department or shared project" ON public.tasks;
DROP POLICY IF EXISTS "Tasks viewable by same department" ON public.tasks;
DROP POLICY IF EXISTS "Tasks viewable by sector, assignee, or shared" ON public.tasks;
CREATE POLICY "Tasks viewable by sector, assignee, or shared"
  ON public.tasks FOR SELECT TO authenticated
  USING (
    (
      is_personal = true AND (auth.uid() = creator_id OR auth.uid() = assignee_id)
    )
    OR
    (
      (is_personal = false OR is_personal IS NULL)
      AND (
        auth.uid() = creator_id
        OR auth.uid() = assignee_id
        OR public.same_department(creator_id)
        OR (assignee_id IS NOT NULL AND public.same_department(assignee_id))
        OR (project_id IS NOT NULL AND public.can_access_project_member(project_id))
        OR (public.my_department_id() IS NOT NULL AND public.my_department_id() = ANY(shared_department_ids))
        OR auth.uid() = ANY(shared_user_ids)
      )
    )
  );
