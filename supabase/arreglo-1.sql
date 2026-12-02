-- Arreglo: el admin también puede guardar solicitudes de vendedor (necesario al pasar los datos)
drop policy if exists crear on public.solicitudes_vendedor;
create policy crear on public.solicitudes_vendedor for insert to authenticated
  with check (public.es_admin() or datos->>'usuarioId' = public.mi_id()::text);
