drop extension if exists "pg_net";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION extensions.grant_pg_cron_access()
 RETURNS event_trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF EXISTS (
    SELECT
    FROM pg_event_trigger_ddl_commands() AS ev
    JOIN pg_extension AS ext
    ON ev.objid = ext.oid
    WHERE ext.extname = 'pg_cron'
  )
  THEN
    grant usage on schema cron to postgres with grant option;

    alter default privileges in schema cron grant all on tables to postgres with grant option;
    alter default privileges in schema cron grant all on functions to postgres with grant option;
    alter default privileges in schema cron grant all on sequences to postgres with grant option;

    alter default privileges for user supabase_admin in schema cron grant all
        on sequences to postgres with grant option;
    alter default privileges for user supabase_admin in schema cron grant all
        on tables to postgres with grant option;
    alter default privileges for user supabase_admin in schema cron grant all
        on functions to postgres with grant option;

    grant all privileges on all tables in schema cron to postgres with grant option;
    revoke all on table cron.job from postgres;
    grant select on table cron.job to postgres with grant option;
  END IF;
END;
$function$
;

CREATE OR REPLACE FUNCTION extensions.grant_pg_net_access()
 RETURNS event_trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_event_trigger_ddl_commands() AS ev
    JOIN pg_extension AS ext
    ON ev.objid = ext.oid
    WHERE ext.extname = 'pg_net'
  )
  THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_roles
      WHERE rolname = 'supabase_functions_admin'
    )
    THEN
      CREATE USER supabase_functions_admin NOINHERIT CREATEROLE LOGIN NOREPLICATION;
    END IF;

    GRANT USAGE ON SCHEMA net TO supabase_functions_admin, postgres, anon, authenticated, service_role;

    IF EXISTS (
      SELECT FROM pg_extension
      WHERE extname = 'pg_net'
      -- all versions in use on existing projects as of 2025-02-20
      -- version 0.12.0 onwards don't need these applied
      AND extversion IN ('0.2', '0.6', '0.7', '0.7.1', '0.8', '0.10.0', '0.11.0')
    ) THEN
      ALTER function net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) SECURITY DEFINER;
      ALTER function net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) SECURITY DEFINER;

      ALTER function net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) SET search_path = net;
      ALTER function net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) SET search_path = net;

      REVOKE ALL ON FUNCTION net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) FROM PUBLIC;
      REVOKE ALL ON FUNCTION net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) FROM PUBLIC;

      GRANT EXECUTE ON FUNCTION net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) TO supabase_functions_admin, postgres, anon, authenticated, service_role;
      GRANT EXECUTE ON FUNCTION net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) TO supabase_functions_admin, postgres, anon, authenticated, service_role;
    END IF;
  END IF;
END;
$function$
;

drop trigger if exists "update_company_details_updated_at" on "public"."company_details";

drop policy "Users can create their own company details" on "public"."company_details";

drop policy "Users can delete their own company details" on "public"."company_details";

drop policy "Users can update their own company details" on "public"."company_details";

drop policy "Users can view their own company details" on "public"."company_details";

revoke delete on table "public"."company_details" from "anon";

revoke insert on table "public"."company_details" from "anon";

revoke references on table "public"."company_details" from "anon";

revoke select on table "public"."company_details" from "anon";

revoke trigger on table "public"."company_details" from "anon";

revoke truncate on table "public"."company_details" from "anon";

revoke update on table "public"."company_details" from "anon";

revoke delete on table "public"."company_details" from "authenticated";

revoke insert on table "public"."company_details" from "authenticated";

revoke references on table "public"."company_details" from "authenticated";

revoke select on table "public"."company_details" from "authenticated";

revoke trigger on table "public"."company_details" from "authenticated";

revoke truncate on table "public"."company_details" from "authenticated";

revoke update on table "public"."company_details" from "authenticated";

revoke delete on table "public"."company_details" from "service_role";

revoke insert on table "public"."company_details" from "service_role";

revoke references on table "public"."company_details" from "service_role";

revoke select on table "public"."company_details" from "service_role";

revoke trigger on table "public"."company_details" from "service_role";

revoke truncate on table "public"."company_details" from "service_role";

revoke update on table "public"."company_details" from "service_role";

alter table "public"."company_details" drop constraint "company_details_user_id_fkey";

alter table "public"."company_details" drop constraint "company_details_user_id_key";

alter table "public"."company_details" drop constraint "fk_user";

alter table "public"."company_details" drop constraint "company_details_pkey";

drop index if exists "public"."company_details_pkey";

drop index if exists "public"."company_details_user_id_key";

drop index if exists "public"."idx_company_details_user_id";

drop table "public"."company_details";


  create table "public"."cutting_items" (
    "id" uuid not null default gen_random_uuid(),
    "cutting_list_id" uuid not null,
    "serial_no" integer not null,
    "part_name" text not null,
    "width" numeric not null,
    "height" numeric not null,
    "quantity" integer default 1,
    "thickness" text,
    "additional" text,
    "created_at" timestamp with time zone default now()
      );



  create table "public"."cutting_lists" (
    "id" uuid not null default gen_random_uuid(),
    "project_id" uuid not null,
    "section_number" text not null,
    "created_at" timestamp with time zone default now()
      );


alter table "public"."cutting_lists" enable row level security;


  create table "public"."drawings" (
    "id" uuid not null default gen_random_uuid(),
    "project_id" uuid not null,
    "url" text not null,
    "filename" text not null,
    "created_at" timestamp with time zone default now()
      );



  create table "public"."projects" (
    "id" uuid not null default gen_random_uuid(),
    "user_id" uuid not null,
    "name" text not null,
    "description" text,
    "created_at" timestamp with time zone default now(),
    "updated_at" timestamp with time zone default now(),
    "deleted_at" timestamp with time zone,
    "status" text default 'draft'::text
      );


CREATE UNIQUE INDEX cutting_items_pkey ON public.cutting_items USING btree (id);

CREATE UNIQUE INDEX cutting_lists_pkey ON public.cutting_lists USING btree (id);

CREATE UNIQUE INDEX drawings_pkey ON public.drawings USING btree (id);

CREATE INDEX idx_cutting_lists_project_id ON public.cutting_lists USING btree (project_id);

CREATE INDEX idx_drawings_project_id ON public.drawings USING btree (project_id);

CREATE INDEX idx_projects_status ON public.projects USING btree (status);

CREATE INDEX idx_projects_user_id ON public.projects USING btree (user_id);

CREATE UNIQUE INDEX projects_pkey ON public.projects USING btree (id);

alter table "public"."cutting_items" add constraint "cutting_items_pkey" PRIMARY KEY using index "cutting_items_pkey";

alter table "public"."cutting_lists" add constraint "cutting_lists_pkey" PRIMARY KEY using index "cutting_lists_pkey";

alter table "public"."drawings" add constraint "drawings_pkey" PRIMARY KEY using index "drawings_pkey";

alter table "public"."projects" add constraint "projects_pkey" PRIMARY KEY using index "projects_pkey";

alter table "public"."cutting_items" add constraint "cutting_items_cutting_list_id_fkey" FOREIGN KEY (cutting_list_id) REFERENCES cutting_lists(id) not valid;

alter table "public"."cutting_items" validate constraint "cutting_items_cutting_list_id_fkey";

alter table "public"."cutting_items" add constraint "fk_cutting_list" FOREIGN KEY (cutting_list_id) REFERENCES cutting_lists(id) ON DELETE CASCADE not valid;

alter table "public"."cutting_items" validate constraint "fk_cutting_list";

alter table "public"."cutting_lists" add constraint "cutting_lists_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id) not valid;

alter table "public"."cutting_lists" validate constraint "cutting_lists_project_id_fkey";

alter table "public"."cutting_lists" add constraint "fk_project" FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE not valid;

alter table "public"."cutting_lists" validate constraint "fk_project";

alter table "public"."drawings" add constraint "drawings_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id) not valid;

alter table "public"."drawings" validate constraint "drawings_project_id_fkey";

alter table "public"."drawings" add constraint "fk_project" FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE not valid;

alter table "public"."drawings" validate constraint "fk_project";

alter table "public"."projects" add constraint "fk_user" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE not valid;

alter table "public"."projects" validate constraint "fk_user";

alter table "public"."projects" add constraint "projects_status_check" CHECK ((status = ANY (ARRAY['draft'::text, 'in_progress'::text, 'completed'::text]))) not valid;

alter table "public"."projects" validate constraint "projects_status_check";

alter table "public"."projects" add constraint "projects_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) not valid;

alter table "public"."projects" validate constraint "projects_user_id_fkey";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$
;


  create policy "Users can create cutting items"
  on "public"."cutting_items"
  as permissive
  for insert
  to authenticated
with check ((EXISTS ( SELECT 1
   FROM (cutting_lists
     JOIN projects ON ((projects.id = cutting_lists.project_id)))
  WHERE ((cutting_lists.id = cutting_items.cutting_list_id) AND (projects.user_id = auth.uid())))));



  create policy "Users can view cutting items"
  on "public"."cutting_items"
  as permissive
  for select
  to authenticated
using ((EXISTS ( SELECT 1
   FROM (cutting_lists
     JOIN projects ON ((projects.id = cutting_lists.project_id)))
  WHERE ((cutting_lists.id = cutting_items.cutting_list_id) AND (projects.user_id = auth.uid())))));



  create policy "Users can create project cutting lists"
  on "public"."cutting_lists"
  as permissive
  for insert
  to authenticated
with check ((EXISTS ( SELECT 1
   FROM projects
  WHERE ((projects.id = cutting_lists.project_id) AND (projects.user_id = auth.uid())))));



  create policy "Users can view project cutting lists"
  on "public"."cutting_lists"
  as permissive
  for select
  to authenticated
using ((EXISTS ( SELECT 1
   FROM projects
  WHERE ((projects.id = cutting_lists.project_id) AND (projects.user_id = auth.uid())))));



  create policy "Users can create project drawings"
  on "public"."drawings"
  as permissive
  for insert
  to authenticated
with check ((EXISTS ( SELECT 1
   FROM projects
  WHERE ((projects.id = drawings.project_id) AND (projects.user_id = auth.uid())))));



  create policy "Users can view project drawings"
  on "public"."drawings"
  as permissive
  for select
  to authenticated
using ((EXISTS ( SELECT 1
   FROM projects
  WHERE ((projects.id = drawings.project_id) AND (projects.user_id = auth.uid())))));



  create policy "Enable all operations for authenticated users"
  on "public"."projects"
  as permissive
  for all
  to authenticated
using ((auth.uid() = user_id))
with check ((auth.uid() = user_id));


CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


