-- ============================================================
-- Arreglo 3: recuperar la contraseña con un código por correo
-- ============================================================
-- Supabase genera el código de 6 dígitos, lo guarda cifrado y se lo manda
-- a EmailJS directamente (el navegador nunca lo ve). El código vence a los
-- 15 minutos y permite 5 intentos. Con el código correcto se cambia la
-- contraseña de la cuenta en Supabase Auth.
--
-- ANTES DE CORRER: en EmailJS › Account › Security activa
-- "Allow EmailJS API for non-browser applications", y copia tu Private Key
-- (Account › General › API keys). Pégala abajo, en el PASO 2.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_net;

-- Claves que solo usa la base de datos (nadie las puede leer desde la tienda)
create table if not exists public.ajustes_privados (clave text primary key, valor text not null);
alter table public.ajustes_privados enable row level security;
revoke all on public.ajustes_privados from anon, authenticated;

create table if not exists public.codigos_recuperacion (
  id bigint generated always as identity primary key,
  usuario uuid not null,
  correo text not null,
  codigo_hash text not null,
  expira timestamptz not null,
  intentos int not null default 0,
  usado boolean not null default false,
  creado timestamptz not null default now()
);
alter table public.codigos_recuperacion enable row level security;
revoke all on public.codigos_recuperacion from anon, authenticated;
create index if not exists codigos_recuperacion_usuario on public.codigos_recuperacion (usuario, creado desc);

-- Busca la cuenta por correo o por nombre de usuario (admin123)
create or replace function public._cuenta_por_identificador(identificador text)
returns table (uid uuid, correo text, nombre text)
language sql stable security definer set search_path = public, auth as $$
  select au.id, au.email::text, coalesce(u.datos->>'nombre', split_part(au.email::text, '@', 1))
  from auth.users au left join public.usuarios u on u.auth_id = au.id
  where lower(au.email) = lower(trim(identificador)) or lower(u.datos->>'usuario') = lower(trim(identificador))
  limit 1
$$;

-- 1) Pedir el código: lo genera, lo guarda cifrado y lo manda por correo
create or replace function public.pedir_codigo_recuperacion(identificador text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  c record; ultimo timestamptz; en_la_hora int; codigo text; cfg jsonb; nombre_seguro text; html text; url text;
begin
  select * into c from public._cuenta_por_identificador(identificador);
  -- Si la cuenta no existe se responde igual, para no revelar qué correos están registrados
  if c.uid is null then return jsonb_build_object('ok', true, 'correo', null); end if;

  select max(creado), count(*) filter (where creado > now() - interval '1 hour')
    into ultimo, en_la_hora from public.codigos_recuperacion where usuario = c.uid;
  if ultimo is not null and ultimo > now() - interval '60 seconds' then
    return jsonb_build_object('ok', false, 'error', 'Espera un minuto antes de pedir otro código.');
  end if;
  if en_la_hora >= 5 then
    return jsonb_build_object('ok', false, 'error', 'Pediste muchos códigos. Vuelve a intentarlo en una hora.');
  end if;

  select coalesce(jsonb_object_agg(clave, valor), '{}'::jsonb) into cfg from public.ajustes_privados;
  if coalesce(cfg->>'emailjs_private_key', '') in ('', 'PEGA_AQUI') or coalesce(cfg->>'emailjs_public_key', '') in ('', 'PEGA_AQUI') then
    return jsonb_build_object('ok', false, 'error', 'La tienda todavía no tiene configurado el envío de códigos. Escríbenos por WhatsApp.');
  end if;

  codigo := lpad((((('x' || encode(gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000))::text, 6, '0');
  update public.codigos_recuperacion set usado = true where usuario = c.uid and not usado;
  insert into public.codigos_recuperacion (usuario, correo, codigo_hash, expira)
    values (c.uid, c.correo, crypt(codigo, gen_salt('bf')), now() + interval '15 minutes');

  url := coalesce(cfg->>'url_tienda', 'https://camiloalbertleon.github.io/Cell-The-End/');
  nombre_seguro := replace(replace(replace(split_part(c.nombre, ' ', 1), '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
  html := format($h$<div style="background:#F4F6FB;padding:32px 12px;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="padding:28px 32px 8px"><img src="%simg/app/logo-completo-claro.png" width="186" height="45" alt="Cel The End" style="display:block;border:0"></td></tr>
<tr><td style="padding:8px 32px 0;color:#121A3D;font-size:22px;font-weight:bold">Hola, %s</td></tr>
<tr><td style="padding:12px 32px 0;color:#4A5578;font-size:15px;line-height:1.5">Recibimos una solicitud para cambiar la contraseña de tu cuenta. Escribe este código en la tienda:</td></tr>
<tr><td align="center" style="padding:24px 32px"><div style="display:inline-block;background:#EEF2FF;border-radius:12px;padding:16px 28px;font-size:34px;font-weight:bold;letter-spacing:10px;color:#2B59E8">%s</div></td></tr>
<tr><td style="padding:0 32px;color:#4A5578;font-size:14px;line-height:1.5">El código vence en <b>15 minutos</b>. Si no fuiste tú, ignora este correo: tu contraseña no cambia.</td></tr>
<tr><td style="padding:24px 32px 28px;color:#8A93B2;font-size:12px">Cel The End · Nunca te pediremos este código por teléfono ni por WhatsApp.</td></tr>
</table></div>$h$, url, nombre_seguro, codigo);

  perform net.http_post(
    url := 'https://api.emailjs.com/api/v1.0/email/send',
    body := jsonb_build_object(
      'service_id', cfg->>'emailjs_service_id', 'template_id', cfg->>'emailjs_template_id',
      'user_id', cfg->>'emailjs_public_key', 'accessToken', cfg->>'emailjs_private_key',
      'template_params', jsonb_build_object('para', c.correo, 'nombre', c.nombre, 'asunto', 'Tu código para cambiar la contraseña · Cel The End',
        'html', html, 'remitente', 'Cel The End', 'responder_a', coalesce(cfg->>'correo_soporte', ''))),
    headers := '{"Content-Type": "application/json"}'::jsonb);

  return jsonb_build_object('ok', true, 'correo', regexp_replace(c.correo, '^(.)[^@]*(@.*)$', '\1•••\2'));
end $$;

-- Revisa el código (cuenta intentos fallidos)
create or replace function public._revisar_codigo(identificador text, codigo text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c record; r record;
begin
  select * into c from public._cuenta_por_identificador(identificador);
  if c.uid is null then return jsonb_build_object('ok', false, 'error', 'El código no es correcto.'); end if;
  select * into r from public.codigos_recuperacion where usuario = c.uid and not usado order by creado desc limit 1;
  if r.id is null or r.expira < now() then return jsonb_build_object('ok', false, 'error', 'El código venció. Pide uno nuevo.'); end if;
  if r.intentos >= 5 then return jsonb_build_object('ok', false, 'error', 'Demasiados intentos. Pide un código nuevo.'); end if;
  if crypt(trim(coalesce(codigo, '')), r.codigo_hash) <> r.codigo_hash then
    update public.codigos_recuperacion set intentos = intentos + 1 where id = r.id;
    return jsonb_build_object('ok', false, 'error', case when r.intentos + 1 >= 5 then 'Demasiados intentos. Pide un código nuevo.'
      else format('El código no es correcto. Te quedan %s intentos.', 5 - (r.intentos + 1)) end);
  end if;
  return jsonb_build_object('ok', true, 'uid', c.uid, 'fila', r.id);
end $$;

-- 2) Verificar el código (sin gastarlo todavía)
create or replace function public.verificar_codigo_recuperacion(identificador text, codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  v := public._revisar_codigo(identificador, codigo);
  return case when (v->>'ok')::boolean then jsonb_build_object('ok', true) else v end;
end $$;

-- 3) Cambiar la contraseña con el código correcto
create or replace function public.cambiar_clave_con_codigo(identificador text, codigo text, nueva text) returns jsonb
language plpgsql security definer set search_path = public, extensions, auth as $$
declare v jsonb;
begin
  if length(coalesce(nueva, '')) < 6 then return jsonb_build_object('ok', false, 'error', 'La contraseña debe tener al menos 6 caracteres.'); end if;
  v := public._revisar_codigo(identificador, codigo);
  if not (v->>'ok')::boolean then return v; end if;
  update auth.users set encrypted_password = crypt(nueva, gen_salt('bf')), updated_at = now() where id = (v->>'uid')::uuid;
  update public.codigos_recuperacion set usado = true where id = (v->>'fila')::bigint;
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public._cuenta_por_identificador(text), public._revisar_codigo(text, text) from public, anon, authenticated;
grant execute on function public.pedir_codigo_recuperacion(text), public.verificar_codigo_recuperacion(text, text),
  public.cambiar_clave_con_codigo(text, text, text) to anon, authenticated;

-- ---------- PASO 2: tus claves de EmailJS ----------
-- Cambia cada PEGA_AQUI por el valor de tu cuenta de EmailJS y corre todo.
insert into public.ajustes_privados (clave, valor) values
  ('emailjs_service_id',  'service_ifeyh2q'),
  ('emailjs_template_id', 'template_1lqgih9'),
  ('emailjs_public_key',  'PEGA_AQUI'),   -- Account › General › Public Key
  ('emailjs_private_key', 'PEGA_AQUI'),   -- Account › General › Private Key
  ('correo_soporte',      '2024-0379@unad.edu.do'),
  ('url_tienda',          'https://camiloalbertleon.github.io/Cell-The-End/')
on conflict (clave) do update set valor = excluded.valor where excluded.valor <> 'PEGA_AQUI';
