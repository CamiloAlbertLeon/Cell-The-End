-- Arreglo 2: (1) carpeta PRIVADA para las hojas de vida de las solicitudes de vendedor.
-- Cada persona sube a su propia carpeta; solo ella y el admin pueden abrir el archivo.
insert into storage.buckets (id, name, public) values ('documentos', 'documentos', false)
  on conflict (id) do update set public = false;

drop policy if exists "documentos subir" on storage.objects;
create policy "documentos subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "documentos ver" on storage.objects;
create policy "documentos ver" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (public.es_admin() or (storage.foldername(name))[1] = auth.uid()::text));

-- Teléfono y WhatsApp de contacto en las 4 sucursales
update public.sucursales set datos = datos || '{"telefono":"849-388-8127","whatsapp":"829-017-9696"}'::jsonb;
