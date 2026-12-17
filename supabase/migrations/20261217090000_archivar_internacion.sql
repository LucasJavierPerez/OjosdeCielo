-- Archivar episodios de internación o atención a domicilio sin borrar la historia.
--
-- Mismo criterio que `mascota` y `producto`: no hay DELETE físico porque las
-- evoluciones y cobros son trazables, pero el personal clínico/administrador
-- necesita sacar de las listas episodios de prueba o cargados por error.
--
-- También actualizamos el índice único de episodio activo y las lecturas para
-- que los archivados (o los de mascotas archivadas) no sigan apareciendo ni
-- bloqueen una nueva internación del mismo paciente.

-- ---------------------------------------------------------------------------
-- Índice único: sólo episodios activos no archivados
-- ---------------------------------------------------------------------------

drop index if exists public.internacion_una_activa_por_mascota;
create unique index internacion_una_activa_por_mascota
  on public.internacion (mascota_id, tipo)
  where estado = 'activa' and archivado_en is null;

-- ---------------------------------------------------------------------------
-- Archivar episodio (veterinario o administrador)
-- ---------------------------------------------------------------------------

create or replace function public.archivar_internacion(p_internacion_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.es_veterinario() and not public.es_administrador() then
    raise exception 'Sólo un veterinario o administrador puede archivar este episodio'
      using errcode = '42501';
  end if;

  if not exists (select 1 from public.internacion where id = p_internacion_id) then
    raise exception 'No encontramos ese episodio' using errcode = 'P0002';
  end if;

  update public.internacion
     set archivado_en = now()
   where id = p_internacion_id
     and archivado_en is null;
end;
$$;

revoke execute on function public.archivar_internacion from public, anon;
grant execute on function public.archivar_internacion to authenticated;

-- ---------------------------------------------------------------------------
-- Alta de episodio: ignorar episodios archivados al validar duplicado activo
-- ---------------------------------------------------------------------------

create or replace function public.crear_internacion(
  p_mascota_id   uuid,
  p_motivo       text,
  p_diagnostico  text default null,
  p_ubicacion    text default null,
  p_indicaciones text default null,
  p_tipo         text default 'internacion',
  p_direccion    text default null
)
returns public.internacion
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_internacion public.internacion;
  v_orden_id    uuid;
  v_cliente_id  uuid;
  v_tipo        text := coalesce(nullif(trim(coalesce(p_tipo, '')), ''), 'internacion');
begin
  if not public.es_veterinario() then
    raise exception 'Abrir una internación o una atención a domicilio es un acto clínico.'
      using errcode = '42501';
  end if;

  if v_tipo not in ('internacion', 'domicilio') then
    raise exception 'Tipo de episodio inválido: %', v_tipo using errcode = '22023';
  end if;

  if length(trim(coalesce(p_motivo, ''))) = 0 then
    raise exception 'Hace falta un motivo' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.internacion
     where mascota_id = p_mascota_id
       and tipo = v_tipo
       and estado = 'activa'
       and archivado_en is null
  ) then
    raise exception 'Este paciente ya tiene un episodio de ese tipo activo' using errcode = '22023';
  end if;

  select perfil_id into v_cliente_id
    from public.mascota_tutor
   where mascota_id = p_mascota_id and rol = 'titular' and revocado_en is null
   limit 1;

  insert into public.orden (cliente_id, canal, estado, total, notas)
  values (
    v_cliente_id, 'mostrador', 'borrador', 0,
    case when v_tipo = 'domicilio' then 'Atención a domicilio' else 'Internación' end
  )
  returning id into v_orden_id;

  insert into public.internacion
    (mascota_id, orden_id, tipo, motivo, diagnostico, ubicacion, direccion, indicaciones)
  values (
    p_mascota_id,
    v_orden_id,
    v_tipo,
    trim(p_motivo),
    nullif(trim(coalesce(p_diagnostico, '')), ''),
    nullif(trim(coalesce(p_ubicacion, '')), ''),
    nullif(trim(coalesce(p_direccion, '')), ''),
    nullif(trim(coalesce(p_indicaciones, '')), '')
  )
  returning * into v_internacion;

  return v_internacion;
end;
$$;

revoke execute on function public.crear_internacion from public, anon;
grant execute on function public.crear_internacion to authenticated;

-- ---------------------------------------------------------------------------
-- Lecturas: excluir episodios archivados y pacientes archivados
-- ---------------------------------------------------------------------------

create or replace function public.resumen_internacion(p_internacion_id uuid)
returns table (
  id             uuid,
  mascota_id     uuid,
  mascota        text,
  especie        public.especie,
  orden_id       uuid,
  profesional    text,
  motivo         text,
  diagnostico    text,
  ubicacion      text,
  indicaciones   text,
  estado         public.internacion_estado,
  ingreso_en     timestamptz,
  egreso_en      timestamptz,
  motivo_egreso  text,
  total_cargos   numeric,
  total_pagado   numeric,
  saldo          numeric,
  n_evoluciones  bigint,
  n_estudios     bigint,
  n_medicacion   bigint,
  tipo           text,
  direccion      text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.es_personal_clinica() then
    raise exception 'Sin acceso' using errcode = '42501';
  end if;

  return query
  select i.id, i.mascota_id, m.nombre, m.especie, i.orden_id,
         p.nombre || ' ' || p.apellido,
         i.motivo, i.diagnostico, i.ubicacion, i.indicaciones,
         i.estado, i.ingreso_en, i.egreso_en, i.motivo_egreso,
         o.total,
         coalesce((select sum(pg.monto) from public.pago pg
                    where pg.orden_id = o.id and pg.estado = 'aprobado'), 0),
         o.total - coalesce((select sum(pg.monto) from public.pago pg
                    where pg.orden_id = o.id and pg.estado = 'aprobado'), 0),
         (select count(*) from public.internacion_evolucion e where e.internacion_id = i.id),
         (select count(*) from public.internacion_estudio  s where s.internacion_id = i.id),
         (select count(*) from public.internacion_medicacion x where x.internacion_id = i.id),
         i.tipo, i.direccion
    from public.internacion i
    join public.mascota m on m.id = i.mascota_id
    join public.perfil  p on p.id = i.profesional_id
    join public.orden   o on o.id = i.orden_id
   where i.id = p_internacion_id
     and i.archivado_en is null;
end;
$$;

revoke execute on function public.resumen_internacion from public, anon;
grant execute on function public.resumen_internacion to authenticated;

create or replace function public.internaciones_activas(p_tipo text default null)
returns table (
  id           uuid,
  mascota_id   uuid,
  mascota      text,
  especie      public.especie,
  profesional  text,
  motivo       text,
  ubicacion    text,
  ingreso_en   timestamptz,
  total_cargos numeric,
  total_pagado numeric,
  saldo        numeric,
  tipo         text,
  direccion    text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.es_personal_clinica() then
    raise exception 'Sin acceso' using errcode = '42501';
  end if;

  return query
  select i.id, i.mascota_id, m.nombre, m.especie,
         p.nombre || ' ' || p.apellido,
         i.motivo, i.ubicacion, i.ingreso_en,
         o.total,
         coalesce((select sum(pg.monto) from public.pago pg
                    where pg.orden_id = o.id and pg.estado = 'aprobado'), 0),
         o.total - coalesce((select sum(pg.monto) from public.pago pg
                    where pg.orden_id = o.id and pg.estado = 'aprobado'), 0),
         i.tipo, i.direccion
    from public.internacion i
    join public.mascota m on m.id = i.mascota_id
    join public.perfil  p on p.id = i.profesional_id
    join public.orden   o on o.id = i.orden_id
   where i.estado = 'activa'
     and i.archivado_en is null
     and m.archivado_en is null
     and (p_tipo is null or i.tipo = p_tipo)
   order by i.ingreso_en asc;
end;
$$;

revoke execute on function public.internaciones_activas from public, anon;
grant execute on function public.internaciones_activas to authenticated;

create or replace function public.internaciones_con_saldo(p_tipo text default null)
returns table (
  id           uuid,
  mascota_id   uuid,
  mascota      text,
  especie      public.especie,
  profesional  text,
  egreso_en    timestamptz,
  total_cargos numeric,
  total_pagado numeric,
  saldo        numeric,
  tipo         text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.es_personal_clinica() then
    raise exception 'Sin acceso' using errcode = '42501';
  end if;

  return query
  select i.id, i.mascota_id, m.nombre, m.especie,
         p.nombre || ' ' || p.apellido,
         i.egreso_en,
         o.total,
         coalesce((select sum(pg.monto) from public.pago pg
                    where pg.orden_id = o.id and pg.estado = 'aprobado'), 0),
         o.total - coalesce((select sum(pg.monto) from public.pago pg
                    where pg.orden_id = o.id and pg.estado = 'aprobado'), 0),
         i.tipo
    from public.internacion i
    join public.mascota m on m.id = i.mascota_id
    join public.perfil  p on p.id = i.profesional_id
    join public.orden   o on o.id = i.orden_id
   where i.estado = 'cerrada'
     and i.archivado_en is null
     and m.archivado_en is null
     and (p_tipo is null or i.tipo = p_tipo)
     and o.total - coalesce((select sum(pg.monto) from public.pago pg
                    where pg.orden_id = o.id and pg.estado = 'aprobado'), 0) > 0
   order by i.egreso_en desc;
end;
$$;

revoke execute on function public.internaciones_con_saldo from public, anon;
grant execute on function public.internaciones_con_saldo to authenticated;
